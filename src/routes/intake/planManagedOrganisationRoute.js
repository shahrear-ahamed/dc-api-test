const express = require("express");
const router = express.Router();

const PlanManagedOrganisationController = require("../../app/controller/intake_controllers/PlanManagedOrganisationController");

router
	.route("/")
	.get(PlanManagedOrganisationController.getPlanManagedOrganisations)
	.post(PlanManagedOrganisationController.createPlanManagedOrganisation);

module.exports = router;
