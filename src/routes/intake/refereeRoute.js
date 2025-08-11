const express = require("express");
const router = express.Router();

const refereeController = require("../../app/controller/intake_controllers/RefereeController");

router
	.route("/")
	.get(refereeController.getReferee)
	.post(refereeController.createReferee)
	.delete(refereeController.deleteReferee);

module.exports = router;
