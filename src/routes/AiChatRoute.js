const express = require("express");
const router = express.Router();
const upload = require("../app/middleware/multer.middleware");
const AiChatController = require("../app/controller/AiChatController");

// Upload and process PDF
router
	.route("/")
	.get(AiChatController.getSuccessPDFs)
	.post(
		upload.single("file", {
			fileSize: 10 * 1024 * 1024,
			spacesPath: "ai-chat/with-pdf",
			acceptFormats: ["application/pdf"]
		}),
		AiChatController.withPdf
	);

// get pdf details

// Chat with PDF
router.post("/:pdfId/chat", AiChatController.chatWithPdf);

// Get user's PDFs
// router.get('/', AiChatController.getUserPdfs);

// Delete PDF
router.route("/:pdfId").get(AiChatController.getSinglePdf).delete(AiChatController.deletePdf);

module.exports = router;
