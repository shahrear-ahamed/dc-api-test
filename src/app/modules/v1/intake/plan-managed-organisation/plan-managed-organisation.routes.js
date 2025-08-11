const express = require("express");
const router = express.Router();
const {
	createPlanManagedOrganisation,
	getPlanManagedOrganisations
} = require("./plan-managed-organisation.controller");

// CRUD Routes
router.route("/").get(getPlanManagedOrganisations).post(createPlanManagedOrganisation);

module.exports = router;
