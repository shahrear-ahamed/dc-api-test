const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const insightSchema = new Schema(
	{
		status: {
			type: String,
			enum: ["active", "closed"],
			required: true
		},
		dateIdentified: {
			type: Date,
			required: true
		},
		category: {
			type: String,
			required: true
		},
		linkedTo: {
			type: String,
			required: true
		},
		name: {
			type: String
		},
		title: {
			type: String,
			required: true
		},
		description: {
			type: String,
			required: true
		},
		impactLevel: {
			type: String,
			enum: ["low", "medium", "high"],
			required: true
		},
		assignedTo: [
			{
				type: mongoose.Schema.Types.ObjectId,
				ref: "User",
				required: true
			}
		],
		requestedCompletionDate: {
			type: Date
		},
		dueDate: {
			type: Date,
			default: null
		},
		dueDateConfirmedBy: {
			type: String,
			default: null
		},
		canCompleteWithRequestedTime: {
			type: Boolean,
			default: null
		},
		createdBy: {
			name: {
				type: String,
				required: true
			},
			userId: {
				type: String,
				required: true
			}
		},
		dateResolved: {
			type: Date,
			required: false
		},
		outcome: {
			type: String,
			required: false
		},
		resolvedBy: {
			type: String,
			required: false
		},
		associatedDepartment: {
			type: String
		},
		ticketType: {
			type: String,
			required: true
		},
		rootCause: {
			type: String,
			required: true
		},
		businessImpact: {
			type: String,
			required: true
		},
		sentToExternalDepartment: {
			type: Boolean,
			required: true
		},
		externalDepartment: {
			type: String,
			required: false
		},
		frequency: {
			type: String,
			required: true
		},
		comments: [
			{
				comment_id: Number,
				time: String,
				name: String,
				email: String,
				comment: String,
				mentions: [
					{
						name: {
							type: String
						},
						email: {
							type: String
						}
					}
				],
				replies: [
					{
						comment_id: Number,
						time: String,
						name: String,
						email: String,
						comment: String
					}
				]
			}
		],
		closedOn: {
			type: Date,
			required: false
		}
	},
	{
		versionKey: false,
		timestamps: true
	}
);

const Insight = mongoose.model("Insight", insightSchema);

module.exports = Insight;
