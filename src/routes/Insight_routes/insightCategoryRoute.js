const express = require("express");
const router = express.Router();
const insightCategoryController = require("../../app/controller/Insight_controllers/insightCategoryController");

router
	.route("/")
	.get(insightCategoryController.getAllCategories)
	.post(insightCategoryController.createNewCategory);

router
	.route("/:id")
	.delete(insightCategoryController.deleteCategory)
	.put(insightCategoryController.updateCategory);

module.exports = router;
