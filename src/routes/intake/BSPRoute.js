const express = require("express");
const router = express.Router();

const BSPController = require("../../app/controller/intake_controllers/BSPController");

router.route("/").get(BSPController.getBSPs).post(BSPController.createBSP);

module.exports = router;
