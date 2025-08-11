const mongoose = require("mongoose");

const positionSchema = new mongoose.Schema(
	{
		positionName: {
			type: String,
			required: true
		}
	},
	{
		timestamps: true,
		versionKey: false
	}
);

const Position = mongoose.model("Position", positionSchema);

module.exports = Position;
