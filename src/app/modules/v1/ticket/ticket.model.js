const mongoose = require("mongoose");
const autopopulate = require("mongoose-autopopulate");

const Schema = mongoose.Schema;

const DocumentSchema = new Schema({
	documentName: { type: String, required: true, trim: true },
	documentDescription: { type: String, trim: true, default: "" },
	saveOnDocumentHub: { type: Boolean, default: false },
	documentUrl: { type: String, required: true },
	documentType: {
		type: String,
		required: true,
		enum: ["PDF", "JPG", "JPEG", "PNG", "MP4", "FIG", "AEP", "MP3", "DOCX"],
		uppercase: true
	},
	source: {
		required: true,
		type: String,
		enum: ["Ticket"],
		default: "Ticket"
	},
	size: { type: Number, required: true, max: 20971520, default: 0 },
	hasExpiry: { type: Boolean, default: false },
	expiryDate: {
		type: Date,
		validate: {
			validator: function (value) {
				return !this.hasExpiry || (this.hasExpiry && value != null);
			},
			message: "Expiry date is required when hasExpiry is true"
		}
	},
	uploadedBy: {
		type: Schema.Types.ObjectId,
		ref: "User",
		required: [true, "Uploader information is required"]
	},
	uploadTime: { type: Date, default: Date.now, immutable: true }
});

const FollowUpSchema = new Schema({
	title: { type: String, required: true },
	dueDate: { type: Date, required: true },
	isAssigned: { type: Boolean, default: false },
	assignedTo: {
		type: Schema.Types.ObjectId,
		ref: "User",
		autopopulate: { select: "name avatar" }
	},
	createdBy: {
		type: Schema.Types.ObjectId,
		ref: "User",
		required: true,
		immutable: true,
		autopopulate: { select: "name avatar" }
	},
	completionNote: {
		type: String,
		required: function () {
			return this.status === "Completed";
		},
		max: 250
	},
	details: { type: String, max: 300 },
	status: {
		type: String,
		enum: ["Not Started", "In Progress", "Completed"],
		default: "Not Started"
	},
	completedBy: {
		type: Schema.Types.ObjectId,
		ref: "User",
		autopopulate: { select: "name avatar" }
	},
	completedDate: {
		type: Date
	}
});

// Apply plugin
FollowUpSchema.plugin(autopopulate);

const TicketSchema = new Schema(
	{
		dueDate: {
			type: Date,
			default: null
		},
		dueDateConfirmedBy: {
			type: Schema.Types.ObjectId,
			ref: "User",
			default: null,
			autopopulate: { select: "name avatar" }
		},

		priority: {
			type: String,
			enum: ["High", "Medium", "Low"],
			default: "Low"
		},
		status: {
			type: String,
			enum: ["Not Started", "In Progress", "Completed"],
			default: "Not Started"
		},
		completedDate: {
			type: Date,
			default: null
		},
		ticketName: {
			type: String
		},

		linkTo: {
			type: String,
			enum: ["Staff", "Participant", "Other"],
			required: true
		},

		staffId: {
			type: Schema.Types.ObjectId,
			ref: "User",
			required: function () {
				return this.linkTo === "Staff";
			},
			autopopulate: { select: "name avatar" },
			validate: {
				validator: function (value) {
					// If linkTo is NOT 'Staff', staffId should not be provided
					return this.linkTo === "Staff" || value == null;
				},
				message: "Staff ID should not be provided when not linked to Staff"
			}
		},

		participantId: {
			type: Schema.Types.ObjectId,
			ref: "ParticipantProfile",
			required: function () {
				return this.linkTo === "Participant";
			},
			autopopulate: { select: "name avatar" },
			validate: {
				validator: function (value) {
					// If linkTo is NOT 'Participant', participantId should not be provided
					return this.linkTo === "Participant" || value == null;
				},
				message: "Participant ID should not be provided when not linked to Participant"
			}
		},

		othersName: {
			type: String,
			required: function () {
				return this.linkTo === "Other";
			},
			validate: {
				validator: function (value) {
					// If linkTo is NOT 'Other', othersName should not be provided
					return this.linkTo === "Other" || !value || value.trim().length === 0;
				},
				message: "Other name should not be provided when not linked to Other"
			}
		},

		description: {
			type: String,
			max: 500
		},

		isIssue: {
			type: Boolean,
			default: false
		},

		issueName: {
			type: String
		},

		source: {
			type: String,
			enum: ["Ticket", "Notebook"],
			default: "Ticket",
			immutable: true
		},

		// Followups
		followups: [FollowUpSchema],

		// Documents
		isUpload: { type: Boolean, default: false },
		documents: [DocumentSchema],

		category: {
			type: String
		},

		impactLevel: {
			type: String,
			enum: ["low", "medium", "high"]
		},
		assignedTo: [
			{
				type: mongoose.Schema.Types.ObjectId,
				ref: "User",
				required: true,
				autopopulate: { select: "name avatar" }
			}
		],
		requestedCompletionDate: {
			type: Date
		},
		canCompleteWithRequestedTime: {
			type: Boolean,
			default: null
		},
		createdBy: {
			type: Schema.Types.ObjectId,
			ref: "User",
			required: true,
			autopopulate: { select: "name avatar" }
		},
		dateResolved: {
			type: Date
		},
		outcome: {
			type: String
		},
		resolvedBy: {
			type: String
		},
		associatedDepartment: {
			type: String
		},
		frequency: {
			type: String
		},
		businessImpact: {
			type: String
		},
		sentToExternalDepartment: {
			type: Boolean
		},
		externalDepartment: {
			type: String
		},
		comments: [
			{
				time: {
					type: Date,
					default: Date.now,
					immutable: true
				},
				commentUser: {
					type: Schema.Types.ObjectId,
					ref: "User",
					required: true,
					autopopulate: { select: "name email" }
				},
				comment: {
					type: String,
					trim: true,
					maxlength: 100,
					required: true
				},
				mentions: [
					{ type: Schema.Types.ObjectId, ref: "User", autopopulate: { select: "name email" } }
				],
				replies: [
					{
						time: {
							type: Date,
							default: Date.now,
							immutable: true
						},
						replyUser: {
							type: Schema.Types.ObjectId,
							ref: "User",
							required: true,
							autopopulate: { select: "name email" }
						},
						replyComment: {
							type: String,
							trim: true,
							maxlength: 100,
							required: true
						}
					}
				]
			}
		],
		viewedBy: [
			{
				user: {
					type: mongoose.Schema.Types.ObjectId,
					ref: "User"
				},
				viewedAt: {
					type: Date,
					default: Date.now
				}
			}
		]
	},
	{
		timestamps: true,
		visionKey: false
	}
);

TicketSchema.plugin(autopopulate);

const Ticket = mongoose.model("Ticket", TicketSchema);
module.exports = Ticket;
