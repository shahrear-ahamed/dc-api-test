const express = require("express");
const router = express.Router();
const ticketTypeController = require("../../app/controller/Insight_controllers/ticketTypeController");

router
	.route("/")
	.get(ticketTypeController.getAllTicketType)
	.post(ticketTypeController.createNewTicketType);

router
	.route("/:id")
	.get(ticketTypeController.getTicketType)
	.delete(ticketTypeController.deleteTicketType)
	.put(ticketTypeController.updateTicketType);

module.exports = router;
