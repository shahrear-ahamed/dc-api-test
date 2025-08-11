const express = require("express");
const router = express.Router();
const dsSalesController = require("../app/controller/salesDsController");
const summaryDsController = require("../app/controller/summaryDsController");

router
	.route("/ds")
	.get(dsSalesController.getAllSales)
	.post(dsSalesController.createSales)
	.delete(dsSalesController.deleteOne);

router
	.route("/ds/summary")
	.get(summaryDsController.getAllSummary)
	.post(summaryDsController.createSummary)
	.delete(summaryDsController.deleteOne);

module.exports = router;
