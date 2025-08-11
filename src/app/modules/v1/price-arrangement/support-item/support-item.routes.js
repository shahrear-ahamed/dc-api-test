const express = require("express");
const router = express.Router();
const { addSupportItem } = require("./support-item.controller");

// CRUD Routes
router.route("/").post(addSupportItem);

module.exports = router;
