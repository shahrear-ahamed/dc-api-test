const express = require("express");
const router = express.Router();
const {
	getSuccessPDFs,
	withPdf,
	chatWithPdf,
	getSinglePdf,
	deletePdf
} = require("./ai-chat.controller");
const upload = require("@src/app/middleware/multer.middleware");

// CRUD Routes
router
	.route("/")
	.get(getSuccessPDFs)
	.post(
		upload.single("file", {
			fileSize: 10 * 1024 * 1024,
			spacesPath: "ai-chat/with-pdf",
			acceptFormats: ["application/pdf"]
		}),
		withPdf
	);

// get pdf details

// Chat with PDF
router.post("/:pdfId/chat", chatWithPdf);

// Get user's PDFs
// router.get('/', getUserPdfs);

// Delete PDF
router.route("/:pdfId").get(getSinglePdf).delete(deletePdf);

module.exports = router;
