const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const MeetingScheduleSchema = new Schema({
	start: {
		type: Date,
		required: true
	},
	end: {
		type: Date,
		required: true
	},
	title: {
		type: String,
		default: "Meeting"
	},
	notes: {
		type: String
	},
	staffId: {
		type: String
	},
	staffName: {
		type: String
	},
	participantId: {
		type: String
	},
	participantName: {
		type: String
	}
});

const StaffSchema = new Schema({
	user: {
		type: mongoose.Schema.Types.ObjectId,
		ref: "User",
		required: true,
		unique: true
	},
	staffGender: {
		type: String
	},
	staffDOB: {
		type: Date
	},
	staffPhone: {
		type: String
	},
	address: {
		staffFullAddress: { type: String },
		street: { type: String },
		suburb: { type: String },
		state: { type: String },
		postCode: { type: String },
		city: { type: String },
		country: { type: String },
		lat: { type: String },
		lng: { type: String }
	},
	joiningDate: {
		type: Date
	},
	meetingSchedules: [MeetingScheduleSchema]
});

const StaffModel = mongoose.model("Staff", StaffSchema);

module.exports = StaffModel;
