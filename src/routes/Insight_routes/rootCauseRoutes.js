const express = require("express");
const router = express.Router();
const rootCauseController = require("../../app/controller/Insight_controllers/rootCauseController");

router
	.route("/")
	.get(rootCauseController.getAllRootCauses)
	.post(rootCauseController.createNewRootCause);

router
	.route("/:id")
	.delete(rootCauseController.deleteRootCause)
	.put(rootCauseController.updateRootCause);

module.exports = router;
