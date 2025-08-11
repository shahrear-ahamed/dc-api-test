const express = require("express");
const router = express.Router();

const AlliedHealthController = require("../../app/controller/intake_controllers/AlliedHealthController");

router
	.route("/")
	.get(AlliedHealthController.getAlliedHealth)
	.post(AlliedHealthController.createAlliedHealth);

module.exports = router;
