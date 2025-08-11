const express = require("express");
const router = express.Router();
const insightController = require("../../app/controller/Insight_controllers/insightController");

router.route("/").get(insightController.getAllInsights).post(insightController.createNewInsight);

router.route("/:id").get(insightController.getInsightById).put(insightController.updateInsight);

module.exports = router;
