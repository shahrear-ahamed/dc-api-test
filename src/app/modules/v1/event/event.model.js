const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
	{
		eventName: {
			type: String,
			required: true
		},
		budget: {
			type: Number
		},
		type: {
			type: String,
			required: true
		},
		startDate: {
			type: Date,
			required: true
		},
		endDate: {
			type: Date,
			required: false
		},
		duration: {
			type: Number, // in days
			required: true
		},
		eventDescription: {
			type: String,
			required: true
		},
		eventPlan: {
			type: String,
			required: true
		},
		status: {
			type: Boolean,
			default: true
		},
		items: {
			type: [
				{
					itemType: {
						type: String,
						required: true
					},
					description: {
						type: String,
						required: true
					},
					cost: {
						type: Number,
						required: true
					}
				}
			],
			default: []
		},
		noOfRequiredParticipants: {
			type: Number
		},
		participantsIds: {
			type: [String],
			default: []
		},
		participantAttendance: {
			type: Object,
			default: {}
		},
		tasks: {
			type: [
				{
					taskDetails: {
						type: String,
						required: true
					},
					taskStatus: {
						type: String,
						default: "Not Started"
					},
					dueDate: {
						type: Date,
						required: true
					},
					completedOn: {
						type: Date,
						required: false
					}
				}
			],
			default: []
		}
	},
	{
		timestamps: true,
		versionKey: false
	}
);

const Event = mongoose.model("Event", eventSchema);

module.exports = Event;
