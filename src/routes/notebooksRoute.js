const express = require("express");
const notebookController = require("../app/controller/notebooksController");
const upload = require("../app/middleware/multer.middleware");
const router = express.Router();

router
	.route("/:participantId/notebooks")
	.get(notebookController.getAllNotebooksOfAParticipant)
	.post(
		upload.array("documents", {
			fileSize: 20 * 1024 * 1024,
			spacesPath: (req) => `portal/participant/${req.params.participantId}/documents`,
			bulkLimit: 5,
			acceptFormats: [
				"application/pdf",
				"image/jpeg",
				"image/png",
				"image/jpg",
				"application/vnd.openxmlformats-officedocument.wordprocessingml.document"
			]
		}),
		notebookController.createNotebook
	);

// Get single notebook by id
router.get("/:participantId/notebooks/:id", notebookController.getNotebookById);
router.post("/:id/visit", notebookController.recordNotebookView);

module.exports = router;
