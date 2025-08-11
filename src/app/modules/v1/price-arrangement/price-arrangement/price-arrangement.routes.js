const express = require("express");
const router = express.Router();
const {
	getPriceArrangements,
	updateSupportItem,
	deleteSupportItem,
	deleteSubCategory,
	updateSubCategoryName
} = require("./price-arrangement.controller");

// CRUD Routes
router.route("/").get(getPriceArrangements).put(updateSupportItem);

router.route("/delete-support-item").delete(deleteSupportItem);

router.route("/delete-sub-category").delete(deleteSubCategory);

router.route("/update-sub-category-name").put(updateSubCategoryName);

module.exports = router;
