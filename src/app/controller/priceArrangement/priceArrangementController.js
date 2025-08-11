const PriceArrangement = require("../../model/PriceArrangement");

// Controller to get the price arrangement
const getPriceArrangements = async (_req, res) => {
	try {
		const priceArrangements = await PriceArrangement.find();
		res.status(200).json(priceArrangements);
	} catch (error) {
		console.log(error);
		res.status(500).json({ message: "An error occurred.", error: error.message });
	}
};

const updateSupportItem = async (req, res) => {
	const {
		CategoryIndex,
		SupportCategoryIndex,
		selectedItemPrice,
		selectedSupportItemNumber,
		selectedSupportItemApplicableDays,
		selectedSupportItemEndTime,
		selectedSupportItemStartTime,
		PricingType
	} = req.body;

	console.log(req.body);

	try {
		// Fetch all PriceArrangements
		const priceArrangements = await PriceArrangement.find();

		// Validate indices and inputs
		if (!priceArrangements[CategoryIndex]) {
			return res.status(404).json({ message: "Category not found" });
		}
		const category = priceArrangements[CategoryIndex];
		const subCategory = category.SubCategories[SupportCategoryIndex];
		if (!subCategory) {
			return res.status(404).json({ message: "Subcategory not found" });
		}

		// Find support item index
		const supportItemIndex = subCategory.SupportItems.findIndex(
			(item) => item.SupportItemNumber === selectedSupportItemNumber
		);

		if (supportItemIndex === -1) {
			return res.status(404).json({ message: "Support item not found" });
		}

		// Update the price
		priceArrangements[CategoryIndex].SubCategories[SupportCategoryIndex].SupportItems[
			supportItemIndex
		].Price = selectedItemPrice;
		priceArrangements[CategoryIndex].SubCategories[SupportCategoryIndex].SupportItems[
			supportItemIndex
		].ApplicableDays = selectedSupportItemApplicableDays;
		priceArrangements[CategoryIndex].SubCategories[SupportCategoryIndex].SupportItems[
			supportItemIndex
		].StartTime = selectedSupportItemStartTime;
		priceArrangements[CategoryIndex].SubCategories[SupportCategoryIndex].SupportItems[
			supportItemIndex
		].EndTime = selectedSupportItemEndTime;
		priceArrangements[CategoryIndex].SubCategories[SupportCategoryIndex].SupportItems[
			supportItemIndex
		].PricingType = PricingType;

		// Save the updated document back to the database
		await priceArrangements[CategoryIndex].save();

		return res.status(200).json({ message: "Price updated successfully" });
	} catch (error) {
		console.error("Error updating price arrangement:", error);
		return res.status(500).json({ message: "Internal server error" });
	}
};

const deleteSupportItem = async (req, res) => {
	const { CategoryIndex, SupportCategoryIndex, SupportItemNumber } = req.body;

	try {
		// Fetch all PriceArrangements
		const priceArrangements = await PriceArrangement.find();

		// Validate indices and inputs
		if (!priceArrangements[CategoryIndex]) {
			return res.status(404).json({ message: "Category not found" });
		}
		const category = priceArrangements[CategoryIndex];
		const subCategory = category.SubCategories[SupportCategoryIndex];
		if (!subCategory) {
			return res.status(404).json({ message: "Subcategory not found" });
		}

		// Find support item index
		const supportItemIndex = subCategory.SupportItems.findIndex(
			(item) => item.SupportItemNumber === SupportItemNumber
		);

		if (supportItemIndex === -1) {
			return res.status(404).json({ message: "Support item not found" });
		}

		// Remove the support item
		subCategory.SupportItems.splice(supportItemIndex, 1);

		// Save the updated document back to the database
		await priceArrangements[CategoryIndex].save();

		return res.status(200).json({ message: "Support item deleted successfully" });
	} catch (error) {
		console.error("Error deleting support item:", error);
		return res.status(500).json({ message: "Internal server error" });
	}
};

const deleteSubCategory = async (req, res) => {
	const { CategoryIndex, SupportCategoryIndex } = req.body;

	try {
		const priceArrangements = await PriceArrangement.find();

		if (!priceArrangements[CategoryIndex]) {
			return res.status(404).json({ message: "Category not found" });
		}

		if (!priceArrangements[CategoryIndex].SubCategories[SupportCategoryIndex]) {
			return res.status(404).json({ message: "Subcategory not found" });
		}

		priceArrangements[CategoryIndex].SubCategories.splice(SupportCategoryIndex, 1);
		await priceArrangements[CategoryIndex].save();

		return res.status(200).json({ message: "Subcategory deleted successfully" });
	} catch (error) {
		console.error("Error deleting subcategory:", error);
		return res.status(500).json({ message: "Internal server error" });
	}
};

const updateSubCategoryName = async (req, res) => {
	const { CategoryIndex, SupportCategoryIndex, NewSubCategoryName } = req.body;

	try {
		const priceArrangements = await PriceArrangement.find();

		if (!priceArrangements[CategoryIndex]) {
			return res.status(404).json({ message: "Category not found" });
		}

		if (!priceArrangements[CategoryIndex].SubCategories[SupportCategoryIndex]) {
			return res.status(404).json({ message: "Subcategory not found" });
		}

		priceArrangements[CategoryIndex].SubCategories[SupportCategoryIndex].SupportCategoryName =
			NewSubCategoryName;
		await priceArrangements[CategoryIndex].save();

		return res.status(200).json({ message: "Subcategory name updated successfully" });
	} catch (error) {
		console.error("Error updating subcategory name:", error);
		return res.status(500).json({ message: "Internal server error" });
	}
};

module.exports = {
	getPriceArrangements,
	updateSupportItem,
	deleteSupportItem,
	deleteSubCategory,
	updateSubCategoryName
};
