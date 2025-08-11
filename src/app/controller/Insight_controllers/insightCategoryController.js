const insightCategory = require("../../model/Insights/insightCategory");

const getAllCategories = async (req, res) => {
	const { associatedDepartment } = req.query;
	try {
		let categories;
		if (associatedDepartment) {
			// Return categories that match the department or are default
			categories = await insightCategory.find({
				$or: [{ associatedDepartment }, { associatedDepartment: "default" }]
			});
		} else {
			// If no department specified, return all categories
			categories = await insightCategory.find();
		}
		res.status(200).json(categories);
	} catch (error) {
		res.status(500).json({ message: "Error fetching categories", error: error.message });
	}
};

const createNewCategory = async (req, res) => {
	try {
		const { categoryName, createdBy, associatedDepartment } = req.body;

		// Validate required fields
		if (!categoryName || !createdBy) {
			return res.status(400).json({ message: "Category name and creator are required" });
		}

		const newCategory = new insightCategory({
			categoryName,
			createdBy,
			associatedDepartment: associatedDepartment || "default"
		});

		const savedCategory = await newCategory.save();
		res.status(201).json(savedCategory);
	} catch (error) {
		res.status(500).json({ message: "Error creating category", error: error.message });
	}
};

const deleteCategory = async (req, res) => {
	try {
		const { id } = req.params;

		const deletedCategory = await insightCategory.findByIdAndDelete(id);

		if (!deletedCategory) {
			return res.status(404).json({ message: "Category not found" });
		}

		res.status(200).json({ message: "Category deleted successfully", deletedCategory });
	} catch (error) {
		res.status(500).json({ message: "Error deleting category", error: error.message });
	}
};

const updateCategory = async (req, res) => {
	try {
		const { id } = req.params;
		const updates = req.body;

		const updatedCategory = await insightCategory.findByIdAndUpdate(
			id,
			{ $set: updates },
			{ new: true, runValidators: true }
		);

		if (!updatedCategory) {
			return res.status(404).json({ message: "Category not found" });
		}

		res.status(200).json(updatedCategory);
	} catch (error) {
		res.status(500).json({ message: "Error updating category", error: error.message });
	}
};

module.exports = {
	getAllCategories,
	createNewCategory,
	deleteCategory,
	updateCategory
};
