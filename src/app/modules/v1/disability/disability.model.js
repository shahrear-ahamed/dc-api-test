const mongoose = require("mongoose");

const disabilitySchema = new mongoose.Schema(
	{
		name: String
	},
	{
		timestamps: true,
		versionKey: false
	}
);

const Disability = mongoose.model("Disability", disabilitySchema);

module.exports = Disability;
