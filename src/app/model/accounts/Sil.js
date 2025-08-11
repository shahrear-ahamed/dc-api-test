const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const SILSchema = new Schema({
	weekStart: {
		type: Date,
		required: true
	},
	weekEnd: {
		type: Date,
		required: true
	},
	intensity: {
		type: String,
		required: true
	},
	day: {
		type: Number,
		required: true,
		default: 0
	},
	evening: {
		type: Number,
		required: true,
		default: 0
	},
	sleepOverActive: {
		type: Number,
		required: true,
		default: 0
	},
	sleepOver: {
		type: Number,
		required: true,
		default: 0
	},
	saturdayHours: {
		type: Number,
		required: true,
		default: 0
	},
	sundayHours: {
		type: Number,
		required: true,
		default: 0
	},
	publicHolidayHours: {
		type: Number,
		required: true,
		default: 0
	}
});

module.exports = mongoose.model("SIL", SILSchema);
