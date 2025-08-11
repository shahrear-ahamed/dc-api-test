const express = require("express");
const router = express.Router();

const DisabilityController = require("../app/controller/DisabilityController");

router
	.route("/")
	.get(DisabilityController.getAllDisabilities)
	.post(DisabilityController.createDisability);

module.exports = router;
