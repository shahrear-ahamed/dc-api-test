const catchAsync = require("../../../../shared/catchAsync");
const sendResponse = require("../../../../shared/sendResponse");
const { v4: uuidv4 } = require("uuid");
const PdfDocument = require("./PdfDocument.model");
const {
	processPdfFromUrl,
	chatWithPdfFunction,
	deletePdfNamespace
} = require("../../../../utils/AiChat.utils");
const { Types } = require("mongoose");

// Get All
const withPdf = catchAsync(async (req, res) => {
	try {
		const { file } = req;
		const userId = req.user._id;

		if (!file) {
			return res.status(400).json({
				success: false,
				message: "No PDF file uploaded"
			});
		}

		// Validate file properties
		if (!req.uploadedFile || !file.filename || !file.originalname || !file.size) {
			return res.status(400).json({
				success: false,
				message: "Invalid file upload data"
			});
		}

		// Create unique namespace for this PDF
		const namespace = `pdf_${userId}_${uuidv4()}`;

		// Create PDF document record
		const pdfDocument = new PdfDocument({
			userId: userId,
			filename: file.filename,
			originalName: file.originalname,
			fileUrl: req.uploadedFile,
			fileSize: file.size,
			totalPages: 0,
			pineconeNamespace: namespace,
			processingStatus: "processing"
		});

		await pdfDocument.save();

		// Process PDF
		try {
			const result = await processPdfFromUrl(req.uploadedFile, namespace);

			// Update document with processing results
			pdfDocument.totalPages = result.totalPages;
			pdfDocument.vectorCount = result.vectorCount;
			pdfDocument.processingStatus = "completed";
			await pdfDocument.save();

			sendResponse(res, {
				statusCode: 200,
				success: true,
				message: "PDF uploaded and processed successfully",
				data: {
					documentId: pdfDocument._id,
					filename: pdfDocument.originalName,
					totalPages: pdfDocument.totalPages,
					vectorCount: pdfDocument.vectorCount,
					processingStatus: pdfDocument.processingStatus
				}
			});
		} catch (processingError) {
			pdfDocument.processingStatus = "failed";
			await pdfDocument.save();

			console.error("PDF processing failed:", processingError);
			sendResponse(res, {
				statusCode: 500,
				success: false,
				message: processingError.message || "PDF uploaded but processing failed"
			});
		}
	} catch (error) {
		console.error("Upload error:", error);
		res.status(500).json({
			success: false,
			message: "Failed to upload PDF",
			error: error.message
		});
	}
});

const chatWithPdf = catchAsync(async (req, res) => {
	try {
		const { question } = req.body;
		const documentId = req.params.pdfId;
		const _userId = req.user._id;

		// check the id
		if (!Types.ObjectId.isValid(documentId)) {
			sendResponse(res, {
				statusCode: 400,
				success: false,
				message: "Your pdf id not valid"
			});
		}

		if (typeof question !== "string" || question.trim().length === 0) {
			return res.status(400).json({
				success: false,
				message: "Question must be a non-empty string"
			});
		}

		// Find the PDF document
		const pdfDocument = await PdfDocument.findById(documentId);

		if (!pdfDocument) {
			return res.status(404).json({
				success: false,
				message: "PDF document not found"
			});
		}

		if (pdfDocument.processingStatus !== "completed") {
			return res.status(400).json({
				success: false,
				message: `PDF is ${pdfDocument.processingStatus}. Please try again in a moment.`
			});
		}

		// Chat with PDF
		const result = await chatWithPdfFunction(pdfDocument.pineconeNamespace, question.trim());

		res.status(200).json({
			success: true,
			data: {
				answer: result.answer,
				references: result.references,
				time: new Date(),
				confidence: result.confidence
			}
		});
	} catch (error) {
		console.error("Chat error:", error);
		res.status(500).json({
			success: false,
			message: "Failed to process chat request",
			error: error.message
		});
	}
});

const getUserPdfs = catchAsync(async (req, res) => {
	try {
		const userId = req.user._id;

		const pdfs = await PdfDocument.find({
			userId: userId
		})
			.select("_id originalName totalPages processingStatus createdAt fileSize vectorCount")
			.sort({ createdAt: -1 });

		res.status(200).json({
			success: true,
			data: pdfs
		});
	} catch (error) {
		console.error("Get PDFs error:", error);
		res.status(500).json({
			success: false,
			message: "Failed to fetch PDFs",
			error: error.message
		});
	}
});

const deletePdf = catchAsync(async (req, res) => {
	try {
		const { documentId } = req.params;
		const userId = req.user._id;

		if (!documentId) {
			return res.status(400).json({
				success: false,
				message: "Document ID is required"
			});
		}

		const pdfDocument = await PdfDocument.findOne({
			_id: documentId,
			userId: userId
		});

		if (!pdfDocument) {
			return res.status(404).json({
				success: false,
				message: "PDF document not found"
			});
		}

		try {
			// Delete from Pinecone
			await deletePdfNamespace(pdfDocument.pineconeNamespace);
		} catch (pineconeError) {
			console.error("Pinecone deletion error:", pineconeError);
			// Continue with database deletion even if Pinecone fails
		}

		// Delete from database
		await PdfDocument.findByIdAndDelete(documentId);

		res.status(200).json({
			success: true,
			message: "PDF deleted successfully"
		});
	} catch (error) {
		console.error("Delete PDF error:", error);
		res.status(500).json({
			success: false,
			message: "Failed to delete PDF",
			error: error.message
		});
	}
});

const getPdfStatus = catchAsync(async (req, res) => {
	try {
		const { documentId } = req.params;
		const userId = req.user._id;

		if (!documentId) {
			return res.status(400).json({
				success: false,
				message: "Document ID is required"
			});
		}

		const pdfDocument = await PdfDocument.findOne({
			_id: documentId,
			userId: userId
		}).select("processingStatus totalPages vectorCount originalName");

		if (!pdfDocument) {
			return res.status(404).json({
				success: false,
				message: "PDF document not found"
			});
		}

		res.status(200).json({
			success: true,
			data: {
				documentId: pdfDocument._id,
				filename: pdfDocument.originalName,
				processingStatus: pdfDocument.processingStatus,
				totalPages: pdfDocument.totalPages,
				vectorCount: pdfDocument.vectorCount
			}
		});
	} catch (error) {
		console.error("Get PDF status error:", error);
		res.status(500).json({
			success: false,
			message: "Failed to get PDF status",
			error: error.message
		});
	}
});

const getSinglePdf = catchAsync(async (req, res) => {
	const id = req.params.pdfId;

	// check the id
	if (!Types.ObjectId.isValid(id)) {
		sendResponse(res, {
			statusCode: 400,
			success: false,
			message: "Your pdf id not valid"
		});
	}

	const singlePDF = await PdfDocument.findById(id);

	if (!singlePDF) {
		sendResponse(res, {
			statusCode: 404,
			success: false,
			message: "Your pdf not found"
		});
	}

	sendResponse(res, {
		statusCode: 200,
		success: true,
		message: "PDF Document retrieved successfully",
		data: singlePDF
	});
});

const getSuccessPDFs = catchAsync(async (_req, res) => {
	// use filter
	const filter = { processingStatus: "completed" };

	const completedPDFs = await PdfDocument.find(filter);

	if (!completedPDFs) {
		sendResponse(res, {
			statusCode: 404,
			success: false,
			message: "No pdf found"
		});
	}

	sendResponse(res, {
		statusCode: 200,
		success: true,
		message: "PDF Document retrieved successfully",
		data: completedPDFs
	});
});

module.exports = {
	withPdf,
	chatWithPdf,
	getUserPdfs,
	deletePdf,
	getSinglePdf,
	getPdfStatus,
	getSuccessPDFs
};
