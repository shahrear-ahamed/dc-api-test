const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const projectSchema = new mongoose.Schema(
	{
		projectName: {
			type: String,
			required: true
		},
		description: {
			type: String,
			required: true
		},
		status: {
			type: String,
			required: true,
			enum: ["Not Started", "In Planning", "In Progress", "Completed", "Pushed Back", "Completed"]
		},
		startDate: {
			type: Date,
			required: true
		},
		endDate: {
			type: Date,
			required: true
		},
		departments: [
			{
				type: String,
				required: true
			}
		],
		approvalStatus: {
			type: Boolean,
			required: true
		},
		budget: {
			type: Number,
			required: true
		},
		stakeHolders: [
			{
				userId: {
					type: Schema.Types.ObjectId,
					ref: "User",
					required: true
				},
				name: {
					type: String,
					required: true
				},
				email: {
					type: String,
					required: true
				},
				department: [
					{
						type: String,
						required: true
					}
				],
				position: {
					type: String,
					required: true
				}
			}
		],
		completionPercentage: {
			type: Number,
			default: 0
		},
		steps: [
			{
				description: {
					type: String,
					required: true
				},
				startDate: {
					type: Date,
					required: true
				},
				deadline: [
					{
						type: Date,
						required: true
					}
				],
				peopleInvolved: [
					{
						userId: {
							type: Schema.Types.ObjectId,
							ref: "User",
							required: true
						},
						name: {
							type: String,
							required: true
						},
						email: {
							type: String,
							required: true
						},
						department: [
							{
								type: String,
								required: true
							}
						],
						position: {
							type: String,
							required: true
						}
					}
				],
				timeInvested: {
					type: Number
				},
				completeStatus: {
					type: Boolean,
					default: false
				}
			}
		]
	},
	{
		timestamps: true,
		versionKey: false
	}
);

const Project = mongoose.model("Project", projectSchema);

module.exports = Project;
