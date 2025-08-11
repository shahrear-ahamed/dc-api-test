const express = require("express");
const router = express.Router();
const { createDisability, getAllDisabilities } = require("./disability.controller");

// CRUD Routes
router.route("/").get(getAllDisabilities).post(createDisability);

module.exports = router;
