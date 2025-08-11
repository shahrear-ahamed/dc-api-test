const express = require("express");
const router = express.Router();

const participantController = require("../../app/controller/intake_controllers/ParticipantController");

router
	.route("/")
	.get(participantController.getParticipants)
	.post(participantController.createParticipant);

router
	.route("/:id")
	.get(participantController.getParticipant)
	.put(participantController.updateParticipant);

module.exports = router;
