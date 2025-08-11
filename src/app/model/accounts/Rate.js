const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const RateSchema = new Schema({
	weekday: {
		type: Number,
		required: true
	},
	saturday: {
		type: Number,
		required: true
	},
	sunday: {
		type: Number,
		required: true
	},
	publicHoliday: {
		type: Number,
		required: true
	},
	evening: {
		type: Number,
		required: true
	},
	sleepOver: {
		type: Number,
		required: true,
		default: 0
	},
	sleepOverActive: {
		type: Number,
		required: true,
		default: 0
	},
	staWeekday: {
		type: Number,
		required: true,
		default: 0
	},
	staSaturday: {
		type: Number,
		required: true,
		default: 0
	},
	staSunday: {
		type: Number,
		required: true,
		default: 0
	},
	staPublicHoliday: {
		type: Number,
		required: true,
		default: 0
	},
	silWeekday: {
		type: Number,
		required: true,
		default: 0
	},
	silEvening: {
		type: Number,
		required: true,
		default: 0
	},
	silSleepOver: {
		type: Number,
		required: true,
		default: 0
	},
	silSleepActive: {
		type: Number,
		required: true,
		default: 0
	},
	silSaturday: {
		type: Number,
		required: true,
		default: 0
	},
	silSunday: {
		type: Number,
		required: true,
		default: 0
	},
	skillDevelopment: {
		type: Number,
		required: true,
		default: 0
	},
	km: {
		type: Number,
		required: true,
		default: 0
	},
	cos: {
		type: Number,
		required: true,
		default: 0
	}
});

module.exports = mongoose.model("Rate", RateSchema);
