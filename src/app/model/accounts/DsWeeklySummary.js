const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const DsWeeklySummary = new Schema({
	weekEnding: {
		type: Date,
		required: true
	},
	communityA: {
		type: Number,
		required: true
	},
	communityB: {
		type: Number,
		required: true
	},
	communityC: {
		type: Number,
		required: true
	},
	communityD: {
		type: Number,
		required: true
	},
	totalHours: {
		type: Number,
		required: true
	}
});

module.exports = mongoose.model("DsWeeklySummary", DsWeeklySummary);
