const PriceArrangement = require("../price-arrangement/price-arrangement.model");

// Controller to add a new subcategory
const addSubCategory = async (req, res) => {
	try {
		const { Category, SupportCategoryName } = req.body;

		if (!Category || !SupportCategoryName) {
			return res.status(400).json({ message: "Category and SupportCategoryName are required." });
		}

		// Find the category document
		const categoryDoc = await PriceArrangement.findOne({ Category });

		if (!categoryDoc) {
			return res.status(404).json({ message: "Category not found." });
		}

		// Check if the subcategory already exists
		const existingSubCategory = categoryDoc.SubCategories.find(
			(subCategory) => subCategory.SupportCategoryName === SupportCategoryName
		);

		if (existingSubCategory) {
			return res.status(400).json({ message: "Subcategory already exists." });
		}

		// Add the new subcategory
		categoryDoc.SubCategories.push({ SupportCategoryName });
		await categoryDoc.save();
		console.log("New Subcategory added successfully");

		res.status(201).json({ message: "Subcategory added successfully.", categoryDoc });
	} catch (error) {
		console.log(error);
		res.status(500).json({ message: "An error occurred.", error: error.message });
	}
};

module.exports = { addSubCategory };
