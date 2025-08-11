const express = require("express");
const router = express.Router();
const {
	getAllBusinessImpacts,
	createNewBusinessImpact,
	updateBusinessImpact,
	deleteBusinessImpact
} = require("./business-impact.controller");

// CRUD Routes
router.route("/").get(getAllBusinessImpacts).post(createNewBusinessImpact);

router.route("/:id").delete(deleteBusinessImpact).put(updateBusinessImpact);

module.exports = router;
