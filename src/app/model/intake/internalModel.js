const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const internalSchema = new Schema({
	referral: {
		type: Schema.Types.ObjectId,
		ref: "User",
		required: true
	},
	date: {
		type: Date,
		required: true
	},
	department: {
		type: String,
		required: true
	},
	reference: {
		type: Schema.Types.ObjectId,
		ref: "Referee",
		required: true
	}
});

module.exports = mongoose.model("Internal", internalSchema);
