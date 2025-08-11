const PriceArrangement = require("../price-arrangement/price-arrangement.model");

// Controller to add a new support item
const addSupportItem = async (req, res) => {
	try {
		const {
			Category,
			SupportCategoryName,
			SupportItemName,
			SupportItemNumber,
			Price,
			ApplicableDays,
			StartTime,
			EndTime,
			PricingType
		} = req.body;

		if (
			!Category ||
			!SupportCategoryName ||
			!SupportItemName ||
			!SupportItemNumber ||
			!Price ||
			!ApplicableDays.length ||
			!StartTime ||
			!EndTime ||
			!PricingType
		) {
			return res.status(400).json({
				message:
					"All fields are required: Category, SupportCategoryName, SupportItemName, SupportItemNumber, Price."
			});
		}

		// Find the category document
		const categoryDoc = await PriceArrangement.findOne({ Category });

		if (!categoryDoc) {
			return res.status(404).json({ message: "Category not found." });
		}

		// Find the subcategory within the category
		const subCategory = categoryDoc.SubCategories.find(
			(sub) => sub.SupportCategoryName === SupportCategoryName
		);

		if (!subCategory) {
			return res.status(404).json({ message: "Subcategory not found." });
		}

		// Add the new support item to the subcategory
		subCategory.SupportItems.push({
			SupportItemName,
			SupportItemNumber,
			Price,
			ApplicableDays,
			StartTime,
			EndTime,
			PricingType
		});

		await categoryDoc.save();
		console.log("New Support item added successfully");

		res.status(201).json({ message: "Support item added successfully.", categoryDoc });
	} catch (error) {
		console.log(error);
		res.status(500).json({ message: "An error occurred.", error: error.message });
	}
};

module.exports = { addSupportItem };
