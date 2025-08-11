const mongoose = require("mongoose");

const { Schema } = mongoose;

// Schema for Support Items within a subcategory
const supportItemSchema = new Schema({
	SupportItemName: { type: String, required: true },
	SupportItemNumber: { type: String, required: true },
	Price: { type: Number, required: true },
	ApplicableDays: { type: [String], default: [] }, // Array of applicable days
	StartTime: { type: String, default: "" }, // Start time as a string (HH:mm format)
	EndTime: { type: String, default: "" }, // End time as a string (HH:mm format)
	PricingType: { type: String, enum: ["Per Hour", "Per Visit"] },
	Timestamp: { type: Date, default: Date.now }
});

// Schema for Subcategories within a category
const subCategorySchema = new Schema({
	SupportCategoryName: { type: String, required: true },
	SupportItems: [supportItemSchema] // Array of support items
});

// Main schema for price arrangement with enum categories
const priceArrangementSchema = new Schema(
	{
		Category: {
			type: String,
			enum: ["Core Supports", "Capital Supports", "Capacity-Building Supports"],
			required: true
		},
		SubCategories: [subCategorySchema] // Array of subcategories
	},
	{
		timestamps: true,
		versionKey: false
	}
);

const PriceArrangement = mongoose.model("PriceArrangement", priceArrangementSchema);

module.exports = PriceArrangement;
