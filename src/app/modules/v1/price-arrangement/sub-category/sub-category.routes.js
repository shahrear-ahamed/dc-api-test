const express = require("express");
const router = express.Router();
const { addSubCategory } = require("./sub-category.controller");

// CRUD Routes
router.route("/").post(addSubCategory);

module.exports = router;
