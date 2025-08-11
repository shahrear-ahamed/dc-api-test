const express = require("express");
const router = express.Router();

const subCategoryController = require("../../app/controller/priceArrangement/subCategoryController");

router.route("/").post(subCategoryController.addSubCategory);

module.exports = router;
