const express = require("express");
const router = express.Router();
const { createAlliedHealth, getAlliedHealth } = require("./allied-health.controller");

// CRUD Routes
router.route("/").get(getAlliedHealth).post(createAlliedHealth);

module.exports = router;
