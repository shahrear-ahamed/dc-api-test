const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const alliedHealthSchema = new Schema({
	relationshipToParticipant: {
		type: String,
		required: true
	},
	name: {
		type: String,
		required: true
	},
	organisation: {
		type: String,
		required: true
	},
	email: {
		type: String,
		required: true,
		unique: true
	},
	phone: {
		type: String,
		required: true
	}
});

module.exports = mongoose.model("AlliedHealth", alliedHealthSchema);
