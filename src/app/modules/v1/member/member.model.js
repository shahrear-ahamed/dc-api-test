const mongoose = require("mongoose");

const memberSchema = new mongoose.Schema(
	{
		name: {
			type: String,
			required: true
		},
		ndis: {
			type: String,
			required: true
		},
		community: {
			type: String,
			required: true
		},
		isOver: {
			type: Boolean,
			default: false
		},
		isUnder: {
			type: Boolean,
			default: false
		}
	},
	{
		timestamps: true,
		versionKey: false
	}
);

const Member = mongoose.model("Member", memberSchema);

module.exports = Member;
