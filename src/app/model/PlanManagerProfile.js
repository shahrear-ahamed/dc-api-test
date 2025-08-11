const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const PlanManagerSchema = new Schema(
	{
		planManagerName: {
			type: String,
			required: true
		},
		planManagerEmail: {
			type: String,
			required: true,
			unique: true
		},
		planManagerPhoneNumber: {
			type: String,
			required: true
		},
		planManagerAddress: {
			street: String,
			suburb: String,
			state: String,
			postCode: String,
			country: String
		},
		planManagerAvatar: String
	},
	{
		timestamps: true
	}
);

module.exports = mongoose.model("PlanManager", PlanManagerSchema);
