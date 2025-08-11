const mongoose = require("mongoose");

const compareSchema = new mongoose.Schema(
	{
		// define fields here
	},
	{
		timestamps: true,
		versionKey: false
	}
);

const Compare = mongoose.model("Compare", compareSchema);

module.exports = Compare;
