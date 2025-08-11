const express = require("express");
const router = express.Router();
const { getAllSales, createSales, deleteOne } = require("./sale.controller");

// CRUD Routes
router.route("/").get(getAllSales).post(createSales).delete(deleteOne);

module.exports = router;
