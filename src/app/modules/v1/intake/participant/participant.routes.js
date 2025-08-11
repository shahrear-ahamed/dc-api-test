const express = require("express");
const router = express.Router();
const {
	createParticipant,
	updateParticipant,
	getParticipants,
	getParticipant
} = require("./participant.controller");

// CRUD Routes
router.route("/").get(getParticipants).post(createParticipant);

router.route("/:id").get(getParticipant).put(updateParticipant);

module.exports = router;
