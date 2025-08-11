const OpenAI = require("openai");
const fs = require("fs");
const multer = require("multer");
const path = require("path");
const config = require("@src/config");

const openai = new OpenAI({ apiKey: config.openAiApi });

// Upload directory path
const UPLOAD_DIR = "./uploads";

// Configure multer for file uploads
const storage = multer.diskStorage({
	destination: (_req, _file, cb) => {
		// Create uploads directory if it doesn't exist
		if (!fs.existsSync(UPLOAD_DIR)) {
			fs.mkdirSync(UPLOAD_DIR, { recursive: true });
		}
		cb(null, UPLOAD_DIR);
	},
	filename: (_req, _file, cb) => {
		// Generate unique filename
		const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
		cb(null, `audio-${uniqueSuffix}.webm`);
	}
});

const upload = multer({
	storage: storage,
	limits: {
		fileSize: 10 * 1024 * 1024 // 10MB limit
	}
}).single("audio");

// Function to clean up all files in upload directory
const cleanupUploadDirectory = () => {
	try {
		if (fs.existsSync(UPLOAD_DIR)) {
			const files = fs.readdirSync(UPLOAD_DIR);
			files.forEach((file) => {
				const filePath = path.join(UPLOAD_DIR, file);
				try {
					fs.unlinkSync(filePath);
					// console.log('Deleted file:', file);
				} catch (err) {
					console.error("Error deleting file:", file, err);
				}
			});
			// console.log('Upload directory cleanup completed');
		}
	} catch (error) {
		console.error("Error during directory cleanup:", error);
	}
};

// Helper function to determine if error should be shown to frontend
const isImportantError = (error) => {
	const errorMessage = error.message?.toLowerCase() || "";
	const errorCode = error.code?.toLowerCase() || "";

	// Important errors that should be shown to frontend
	const importantErrors = [
		"timeout",
		"connection",
		"network",
		"econnrefused",
		"enotfound",
		"etimedout",
		"rate limit",
		"quota",
		"unauthorized",
		"invalid api key",
		"insufficient_quota",
		"model_not_found"
	];

	return importantErrors.some(
		(keyword) => errorMessage.includes(keyword) || errorCode.includes(keyword)
	);
};

const transcribeAudio = (req, res) => {
	// Handle file upload first
	upload(req, res, async (err) => {
		if (err) {
			console.error("Upload error:", err);
			return res.status(400).json({
				error: "File upload failed",
				showToUser: false
			});
		}

		try {
			if (!req.file) {
				return res.status(400).json({
					error: "No audio file provided",
					showToUser: false
				});
			}

			// console.log('Received audio file:', req.file.filename);

			// Transcribe the audio using OpenAI
			const transcription = await openai.audio.transcriptions.create({
				file: fs.createReadStream(req.file.path),
				model: "whisper-1",
				language: "en"
			});

			// console.log('Transcription result:', transcription.text);

			// Clean up - delete all files in upload directory
			cleanupUploadDirectory();

			// Send transcription back to frontend
			res.json({
				success: true,
				transcription: transcription.text
			});
		} catch (error) {
			console.error("Transcription error:", error);

			// Clean up directory even if there's an error
			cleanupUploadDirectory();

			// Determine if this is an important error to show to user
			const shouldShowToUser = isImportantError(error);

			let userFriendlyMessage = "Transcription failed. Please try again.";

			if (shouldShowToUser) {
				// Provide user-friendly messages for important errors
				const errorMsg = error.message?.toLowerCase() || "";

				if (errorMsg.includes("timeout") || errorMsg.includes("etimedout")) {
					userFriendlyMessage =
						"Connection timeout. Please check your internet connection and try again.";
				} else if (
					errorMsg.includes("connection") ||
					errorMsg.includes("econnrefused") ||
					errorMsg.includes("enotfound")
				) {
					userFriendlyMessage =
						"Unable to connect to the transcription service. Please try again later.";
				} else if (errorMsg.includes("rate limit") || errorMsg.includes("quota")) {
					userFriendlyMessage = "Service limit exceeded. Please wait a moment and try again.";
				} else if (errorMsg.includes("unauthorized") || errorMsg.includes("invalid api key")) {
					userFriendlyMessage = "Authentication error. Please contact support.";
				} else {
					userFriendlyMessage =
						"Network error occurred. Please check your connection and try again.";
				}
			}

			res.status(500).json({
				error: userFriendlyMessage,
				showToUser: shouldShowToUser,
				message: shouldShowToUser ? userFriendlyMessage : error.message
			});
		}
	});
};

module.exports = { transcribeAudio };
