const express = require("express");
const router = express.Router();

const supportItemController = require("../../app/controller/priceArrangement/supportItemController");

router.route("/").post(supportItemController.addSupportItem);

module.exports = router;
