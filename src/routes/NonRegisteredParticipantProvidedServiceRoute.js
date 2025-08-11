const express = require("express");
const router = express.Router();

const nonRegisteredParticipantProvidedServiceController = require("../app/controller/NonRegisteredParticipantProvidedServiceController");

router
	.route("/")
	.get(nonRegisteredParticipantProvidedServiceController.getAllServices)
	.post(nonRegisteredParticipantProvidedServiceController.createService);

router.route("/:id").delete(nonRegisteredParticipantProvidedServiceController.deleteService);

module.exports = router;
