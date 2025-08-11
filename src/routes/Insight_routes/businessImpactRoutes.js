const express = require("express");
const router = express.Router();
const businessImpactController = require("../../app/controller/Insight_controllers/businessImpactController");

router
	.route("/")
	.get(businessImpactController.getAllBusinessImpacts)
	.post(businessImpactController.createNewBusinessImpact);

router
	.route("/:id")
	.delete(businessImpactController.deleteBusinessImpact)
	.put(businessImpactController.updateBusinessImpact);

module.exports = router;
