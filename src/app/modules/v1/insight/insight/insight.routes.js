const express = require("express");
const router = express.Router();
const {
	getAllInsights,
	getInsightById,
	createNewInsight,
	updateInsight
} = require("./insight.controller");

// CRUD Routes
router.route("/").get(getAllInsights).post(createNewInsight);

router.route("/:id").get(getInsightById).put(updateInsight);

module.exports = router;
