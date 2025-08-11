const express = require("express");
const router = express.Router();
const {
	getAllTicketType,
	createNewTicketType,
	getTicketType,
	deleteTicketType,
	updateTicketType
} = require("./ticket-type.controller");

// CRUD Routes
router.route("/").get(getAllTicketType).post(createNewTicketType);

router.route("/:id").get(getTicketType).delete(deleteTicketType).put(updateTicketType);

module.exports = router;
