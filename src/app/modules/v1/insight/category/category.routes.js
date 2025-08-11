const express = require("express");
const router = express.Router();
const {
	getAllCategories,
	createNewCategory,
	deleteCategory,
	updateCategory
} = require("./category.controller");

// CRUD Routes
router.route("/").get(getAllCategories).post(createNewCategory);

router.route("/:id").delete(deleteCategory).put(updateCategory);

module.exports = router;
