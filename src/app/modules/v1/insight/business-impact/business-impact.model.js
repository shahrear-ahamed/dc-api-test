const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const businessImpactSchema = new Schema(
	{
		name: { type: String, required: true },
		createdBy: { type: String, required: true },
		createdAt: { type: Date, default: Date.now },
		associatedDepartment: { type: String, default: "default" }
	},
	{
		timestamps: true,
		versionKey: false
	}
);

const BusinessImpact = mongoose.model("BusinessImpact", businessImpactSchema);
module.exports = BusinessImpact;
