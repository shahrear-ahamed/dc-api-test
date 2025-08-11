const express = require("express");
const router = express.Router();
const {
	getAllNotebooksOfAParticipant,
	createNotebook,
	recordNotebookView,
	getNotebookById,
	addComment,
	addReply
} = require("./notebook.controller");
const upload = require("@src/app/middleware/multer.middleware");

// CRUD Routes
router
	.route("/:participantId")
	.get(getAllNotebooksOfAParticipant)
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
		createNotebook
	);

// Get single notebook by id
router.get("/:participantId/notebooks/:id", getNotebookById);
router.post("/:id/visit", recordNotebookView);
router.route("/:notebookId/comments").put(addComment);
router.route("/:notebookId/comments/:cid/replies").put(addReply);

module.exports = router;
