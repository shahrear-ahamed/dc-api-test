const express = require("express");
const router = express.Router();
const { createBSP, getBSPs } = require("./bsp.controller");

// CRUD Routes
router.route("/").get(getBSPs).post(createBSP);

module.exports = router;
