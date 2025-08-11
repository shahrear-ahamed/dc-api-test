const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const positionSchema = new Schema(
	{
		positionName: {
			type: String,
			required: true
		}
	},
	{ timestamps: true }
);

module.exports = mongoose.model("Position", positionSchema);
