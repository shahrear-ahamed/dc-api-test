const express = require("express");
const router = express.Router();
const {
	createTicket,
	getAllTickets,
	getATicket,
	deleteATicket,
	updateATicket,
	recordTicketView,
	addComment,
	addReply
} = require("./ticket.controller");
const upload = require("@src/app/middleware/multer.middleware");

// CRUD Routes
router
	.route("/")
	.post(
		upload.array("documents", {
			fileSize: 20 * 1024 * 1024,
			spacesPath: `portal/tickets/documents`,
			bulkLimit: 5,
			acceptFormats: [
				"application/pdf",
				"image/jpeg",
				"image/png",
				"image/jpg",
				"application/vnd.openxmlformats-officedocument.wordprocessingml.document"
			]
		}),
		createTicket
	)
	.get(getAllTickets);

router.route("/:id").get(getATicket).put(updateATicket).delete(deleteATicket);
router.route("/:id/view").post(recordTicketView);
router.route("/:id/comments").put(addComment);
router.route("/:id/comments/:cid/replies").put(addReply);

module.exports = router;
