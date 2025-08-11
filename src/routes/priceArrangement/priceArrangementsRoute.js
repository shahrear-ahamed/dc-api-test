const express = require("express");
const router = express.Router();

const priceArrangementController = require("../../app/controller/priceArrangement/priceArrangementController");

router
	.route("/")
	.get(priceArrangementController.getPriceArrangements)
	.put(priceArrangementController.updateSupportItem);

router.route("/delete-support-item").delete(priceArrangementController.deleteSupportItem);

router.route("/delete-sub-category").delete(priceArrangementController.deleteSubCategory);

router.route("/update-sub-category-name").put(priceArrangementController.updateSubCategoryName);

module.exports = router;
