const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const CSVTrackSchema = new Schema({
	InventoryItemCode: { type: String },
	Quantity: { type: Number },
	staffName: { type: String },
	dateOfService: { type: Date },
	timeOfService: { type: String },
	unitAmount: { type: Number },
	totalAmount: { type: Number }
});

module.exports = mongoose.model("CSVTrack", CSVTrackSchema);
