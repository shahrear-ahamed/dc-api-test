import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { PromptTemplate } from "@langchain/core/prompts";
import { ChatOpenAI, OpenAIEmbeddings } from "@langchain/openai";
import { PineconeStore } from "@langchain/pinecone";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { Pinecone } from "@pinecone-database/pinecone";
import axios from "axios";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// Configuration
const config = {
	pineconeIndex: process.env.PINECONE_INDEX_NAME,
	pineconeApiKey: process.env.PINECONE_API_KEY,
	digitalOceanEndPoint: process.env.S3_CDN_ENDPOINT,
	openAIApiKey: process.env.OPEN_AI_API
};

// Initialize services
const pinecone = new Pinecone({ apiKey: config.pineconeApiKey });
const embeddings = new OpenAIEmbeddings({ openAIApiKey: config.openAIApiKey });
const llm = new ChatOpenAI({
	openAIApiKey: config.openAIApiKey,
	modelName: "gpt-3.5-turbo",
	temperature: 0.7
});

// Download PDF from URL
export const downloadPdf = async (url) => {
	const customizedURL = `${config.digitalOceanEndPoint}/${url}`;
	const response = await axios.get(customizedURL, { responseType: "stream" });

	const __filename = fileURLToPath(import.meta.url);
	const __dirname = path.dirname(__filename);
	const tempPath = path.join(__dirname, "../temp", `${Date.now()}.pdf`);

	// Ensure temp directory exists
	fs.mkdirSync(path.dirname(tempPath), { recursive: true });

	const writer = fs.createWriteStream(tempPath);
	response.data.pipe(writer);

	return new Promise((resolve, reject) => {
		writer.on("finish", () => resolve(tempPath));
		writer.on("error", reject);
	});
};

// Query PDF content using vector search
export const queryPdf = async (namespace, query) => {
	try {
		const index = pinecone.index(config.pineconeIndex);
		const vectorStore = await PineconeStore.fromExistingIndex(embeddings, {
			pineconeIndex: index,
			namespace: namespace
		});

		const results = await vectorStore.similaritySearchWithScore(query, 4);
		return results.map(([doc, score]) => ({
			content: doc.pageContent,
			metadata: doc.metadata,
			score: score
		}));
	} catch (error) {
		console.error("Query error:", error);
		throw error;
	}
};

// Create references from chunks
const createReferences = (chunks) => {
	const pageGroups = new Map();

	// Group chunks by page
	chunks.forEach((chunk) => {
		const pageNum = chunk.metadata.pageNumber;
		if (!pageGroups.has(pageNum)) {
			pageGroups.set(pageNum, new Set());
		}
		pageGroups.get(pageNum).add(chunk.metadata.paragraphIndex);
	});

	// Create references for each page
	const references = [];
	Array.from(pageGroups.keys())
		.sort((a, b) => a - b)
		.forEach((pageNum) => {
			const paragraphs = Array.from(pageGroups.get(pageNum)).sort((a, b) => a - b);

			if (paragraphs.length === 1) {
				references.push(`Page ${pageNum}, Paragraph ${paragraphs[0]}`);
			} else {
				references.push(`Page ${pageNum}, Paragraphs ${paragraphs.join(", ")}`);
			}
		});

	return references;
};

// Calculate confidence score
export const calculateConfidence = (chunks) => {
	if (chunks.length === 0) return "0%";
	const avgScore = chunks.reduce((sum, chunk) => sum + chunk.score, 0) / chunks.length;
	return `${Math.ceil(Math.max(0, Math.min(1, 1 - avgScore)) * 100)}%`;
};

// Process PDF from URL and store in vector database
export const processPdfFromUrl = async (fileUrl, namespace) => {
	let tempPath;

	try {
		const index = pinecone.index(config.pineconeIndex);

		// Download and load PDF
		tempPath = await downloadPdf(fileUrl);
		const loader = new PDFLoader(tempPath);
		const docs = await loader.load();

		// Add metadata to documents
		const docsWithMetadata = docs.map((doc, docIndex) => ({
			...doc,
			metadata: {
				...doc.metadata,
				pageNumber: doc.metadata.loc?.pageNumber || docIndex + 1,
				paragraphIndex: docIndex,
				namespace: namespace
			}
		}));

		// Split documents into chunks
		const textSplitter = new RecursiveCharacterTextSplitter({
			chunkSize: 1000,
			chunkOverlap: 200
		});
		const splitDocs = await textSplitter.splitDocuments(docsWithMetadata);

		// Store in Pinecone
		await PineconeStore.fromDocuments(splitDocs, embeddings, {
			pineconeIndex: index,
			namespace: namespace
		});

		return {
			success: true,
			totalPages: docs.length,
			vectorCount: splitDocs.length
		};
	} catch (error) {
		console.error("PDF processing error:", error);
		throw error;
	} finally {
		// Clean up temp file
		if (tempPath && fs.existsSync(tempPath)) {
			fs.unlinkSync(tempPath);
		}
	}
};

// Delete PDF namespace
export const deletePdfNamespace = async (namespace) => {
	try {
		await pinecone.index(config.pineconeIndex).namespace(namespace).deleteAll();
	} catch (error) {
		console.error("Delete namespace error:", error);
		throw error;
	}
};

// Chat with PDF content
export const chatWithPdfFunction = async (namespace, question) => {
	try {
		const relevantChunks = await queryPdf(namespace, question);

		if (relevantChunks.length === 0) {
			return {
				answer: "I couldn't find relevant information in the PDF to answer your question.",
				references: [],
				confidence: "0%"
			};
		}

		// Create context from relevant chunks
		const context = relevantChunks
			.map(
				(chunk, index) =>
					`[Context ${index + 1}] Page ${
						chunk.metadata.pageNumber
					}, Paragraph ${chunk.metadata.paragraphIndex}: ${chunk.content}`
			)
			.join("\n\n");

		// Generate response using LLM
		const prompt = PromptTemplate.fromTemplate(`
      Based on the PDF content provided, answer the question naturally and helpfully.
      
      Context: {context}
      Question: {question}
      
      Provide a clear, conversational answer based only on the provided information.
    `);

		const formattedPrompt = await prompt.format({ context, question });
		const response = await llm.invoke(formattedPrompt);

		return {
			answer: response.content,
			references: createReferences(relevantChunks),
			confidence: calculateConfidence(relevantChunks)
		};
	} catch (error) {
		console.error("Chat service error:", error);
		throw error;
	}
};
