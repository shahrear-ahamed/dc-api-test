const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const insightCategorySchema = new Schema(
	{
		categoryName: { type: String, required: true },
		createdBy: { type: String, required: true },
		createdAt: { type: Date, default: Date.now },
		associatedDepartment: { type: String, default: "default" }
	},
	{
		timestamps: true,
		versionKey: false
	}
);
const InsightCategory = mongoose.model("InsightCategory", insightCategorySchema);

module.exports = InsightCategory;
