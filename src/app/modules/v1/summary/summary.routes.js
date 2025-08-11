const express = require("express");
const router = express.Router();
const { getAllSummary, createSummary, deleteOne } = require("./summary.controller");

// CRUD Routes
router.route("/").get(getAllSummary).post(createSummary).delete(deleteOne);

module.exports = router;
