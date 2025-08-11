const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const DisabilitySchema = new Schema({
	name: String
});

module.exports = mongoose.model("Disability", DisabilitySchema);
