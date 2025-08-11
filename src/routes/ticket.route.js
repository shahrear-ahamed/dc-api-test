const express = require("express");
const {
	createTicket,
	getAllTickets,
	deleteATicket,
	updateATicket,
	getATicket,
	recordTicketView
} = require("../app/controller/ticket.controller");
const upload = require("../app/middleware/multer.middleware");
const router = express.Router();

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

module.exports = router;
