const ParticipantUserModel = require("../../model/intake/participantUserModel");

const hasRequiredAccess = require("../../../utils/userPermission");
const emailTemplates = require("../../../utils/emailTemplates");
const { formatDate } = require("../../../utils/dateFormatter");
const { sendEmail } = require("@src/utils/email");

const getParticipants = async (req, res) => {
	try {
		const { from } = req.query;
		let participants;

		const sortOrder = { _id: -1 }; // Sort by _id in descending order

		if (from === "ds") {
			participants = await ParticipantUserModel.find({
				serviceRequested: { $in: ["Direct Support", "Core Supports"] },
				"completionStatus.status": {
					$in: ["Sent to department", "Service commenced"]
				}
			}).sort(sortOrder);
		} else if (from === "sc") {
			participants = await ParticipantUserModel.find({
				serviceRequested: "Support Coordination",
				"completionStatus.status": {
					$in: ["Sent to department", "Service commenced"]
				}
			}).sort(sortOrder);
		} else if (from === "pm") {
			participants = await ParticipantUserModel.find({
				serviceRequested: "Plan Management",
				"completionStatus.status": {
					$in: ["Sent to department", "Service commenced"]
				}
			}).sort(sortOrder);
		} else if (from === "sc_referral") {
			participants = await ParticipantUserModel.find({
				referralSource: { $exists: true, $ne: null },
				createdFromDepartment: "support-coordination"
			}).sort(sortOrder);
		} else if (from === "ds_referral") {
			participants = await ParticipantUserModel.find({
				referralSource: { $exists: true, $ne: null },
				createdFromDepartment: "direct-support"
			}).sort(sortOrder);
		} else if (from === "pm_referral") {
			participants = await ParticipantUserModel.find({
				referralSource: { $exists: true, $ne: null },
				createdFromDepartment: "plan-management"
			}).sort(sortOrder);
		} else if (from === "intake_internal_referral") {
			participants = await ParticipantUserModel.find({
				referralSource: { $exists: true, $ne: null },
				referralStatus: { $ne: "Pending" } // Exclude participants with "Pending" status
			}).sort(sortOrder);
		} else if (from === "accounts") {
			participants = await ParticipantUserModel.find({
				serviceRequested: {
					$in: ["Direct Support", "Core Supports", "Support Coordination"]
				},
				"completionStatus.status": "Service commenced"
			}).sort(sortOrder);
		} else if (from === "dashboard") {
			participants = await ParticipantUserModel.find({
				$or: [
					{ "completionStatus.status": "Sent to department" },
					{
						"completionStatus.status": "Service commenced",
						anyInvoiceNotReceived: true
					},
					{ referralStatus: "Sent to intake" }
				]
			}).sort(sortOrder);
		} else {
			// Fetch all participants where referralSource is either not present or is 'Accepted'
			participants = await ParticipantUserModel.find({
				$or: [
					{ referralSource: { $exists: false } },
					{ referralSource: null },
					{ referralStatus: "Accepted" }
				]
			}).sort(sortOrder);
		}

		res.status(200).json(participants);
	} catch (error) {
		console.log(error);
		res.status(400).json({ message: error.message });
	}
};

const getParticipant = async (req, res) => {
	try {
		const participantUser = await ParticipantUserModel.findById(req.params.id);
		if (!participantUser) {
			return res.status(404).send({ message: "Participant not found" });
		}
		res.status(200).json(participantUser);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

// Create a new participant
const createParticipant = async (req, res) => {
	try {
		const { email } = req.body;
		if (email) {
			const existingParticipant = await ParticipantUserModel.findOne({ email });
			if (existingParticipant) {
				return res.status(400).json({ message: "This email already exists" });
			}
		}

		const participantUser = new ParticipantUserModel(req.body);
		await participantUser.save();
		res.status(201).send(participantUser);
	} catch (error) {
		console.log(error);
		res.status(400).send(error);
	}
};

// Helper function for recursively adding a reply to a comment and sending emails
const addReply = async (comments, comment_id, reply, intake_id) => {
	comments.map(async (comment) => {
		if (comment.comment_id === comment_id) {
			// Add the reply to the comment
			comment.replies.push({
				comment_id: Date.now(), // Generate unique ID for reply
				time: new Date().toLocaleString(),
				...reply // Spread the reply data
			});

			// Send email notifications to mentioned users
			const emailContent = emailTemplates.replyCommentEmail(
				reply.name,
				reply.comment,
				comment.comment,
				comment.url
			);
			return sendEmail(comment.email, `You've received a reply on your comment`, emailContent);
		} else if (comment.replies && comment.replies.length > 0) {
			// Recursively check for replies if this comment has any
			await addReply(comment.replies, comment_id, reply, intake_id);
		}
		return comment;
	});
};

const calculateTaskProgress = (taskList) => {
	if (!taskList) throw new Error("Task list is missing");

	const totalTasks = taskList.length;
	const completedTasks = taskList.filter((task) => task.status === "Completed").length;
	const completionPercentage =
		totalTasks > 0 ? ((completedTasks / totalTasks) * 100).toFixed(2) : 0;

	return parseFloat(completionPercentage);
};

// Update an existing participant
const updateParticipant = async (req, res) => {
	try {
		const { type, ...updateData } = req.body; // Extract `type` and the remaining data
		if (!type) {
			return res.status(400).send({ message: "Type of update is required" });
		}

		const participantUser = await ParticipantUserModel.findById(req.params.id);

		if (!participantUser) {
			return res.status(404).send({ message: "Participant not found" });
		}

		// Define a mapping of types to update handlers
		const updateHandlers = {
			// Define a mapping of types to update handlers

			updatePlanDetails: ({ planDetails, ROC }) => {
				if (!planDetails) throw new Error("Plan details are required");
				participantUser.commencementDate = planDetails.commencementDate;
				participantUser.serviceRequestedDate = planDetails.serviceRequestedDate;
				participantUser.planEndDate = planDetails.planEndDate;
				participantUser.planStartDate = planDetails.planStartDate;
				participantUser.isDateCompleted = true;
				participantUser.ROC = ROC;
			},

			fundManagement: ({ fundManagement }) => {
				if (!fundManagement) throw new Error("Fund management details are required");
				participantUser.fundManagement = fundManagement;
			},
			updateTotalFunding: ({ totalFunding, currentFunding }) => {
				if (!totalFunding) throw new Error("Total funding details are required");
				participantUser.totalFunding = totalFunding;
				participantUser.currentFunding = currentFunding;
			},
			updateDetails: ({ participantDetails }) => {
				if (!participantDetails) throw new Error("Participant details are required");
				participantUser.details = participantDetails;
			},
			updateDisabilityDetails: ({ disabilityDetails, taskList }) => {
				if (!disabilityDetails) throw new Error("Disability details are required");
				participantUser.disabilityDetails = disabilityDetails;
				participantUser.taskList = taskList;
			},
			updateBSPDetails: ({ BSPDetails, taskList }) => {
				if (!BSPDetails) throw new Error("BSP details are required");
				participantUser.BSPDetails = BSPDetails;
				participantUser.taskList = taskList;
			},
			updateAlliedHealth: ({ alliedHealthDetails }) => {
				if (!alliedHealthDetails) throw new Error("Allied health details are required");
				participantUser.alliedHealthDetails = alliedHealthDetails;
			},
			updateRemainingFunding: ({ currentFunding }) => {
				if (!currentFunding) throw new Error("Remaining funding details are required");
				participantUser.currentFunding = currentFunding;
			},
			updateRosterOfCare: ({ ROC }) => {
				if (!ROC) throw new Error("Roster of care details are required");
				participantUser.ROC = ROC;
			},
			updateCompletionStatus: ({ completionStatus }) => {
				if (!completionStatus) throw new Error("Completion status details are required");
				participantUser.completionStatus = completionStatus;
			},
			sendReferralToIntake: ({ referralSendingStatus, initialIntakeAssignment }) => {
				if (!referralSendingStatus) throw new Error("Referral sending status is missing");

				// Format the referral date
				const formattedDate = formatDate(referralSendingStatus.dateSent);

				// Generate email content
				const emailContent = emailTemplates.referralToIntakeEmail(
					participantUser.name,
					participantUser.referralSource || "Not Provided",
					participantUser.createdFromDepartment || "Not Provided",
					formattedDate,
					`${process.env.DECENT_CARE_PORTAL_URL}/intake/profile/${participantUser._id}`
				);

				// Send email to all initial intake assignments
				initialIntakeAssignment.forEach((assignment) => {
					if (assignment.email) {
						sendEmail(
							assignment.email,
							`New Internal Participant Referral – ${participantUser.name}`,
							emailContent
						);
					}
				});

				participantUser.referralSendingStatus = referralSendingStatus;
				participantUser.initialIntakeAssignment = initialIntakeAssignment;
				participantUser.referralStatus = "Sent to intake";
			},
			updateSendingToDepartmentStatus: ({ sendingToDepartmentStatus, initialAssignment }) => {
				if (!sendingToDepartmentStatus) throw new Error("Referral sending status is missing");
				const deptRouteName = {
					"Direct Support": "direct-support",
					"Support Coordination": "support-coordination",
					"Plan Management": "plan-management"
				};

				const departmentRoute = deptRouteName[participantUser.serviceRequested];
				if (!departmentRoute) throw new Error("Invalid service requested");

				const formattedDate = formatDate(sendingToDepartmentStatus.dateSent);

				const emailContent = emailTemplates.referralToDepartmentEmail(
					participantUser.name,
					participantUser.serviceRequested,
					formattedDate,
					`${process.env.DECENT_CARE_PORTAL_URL}/${departmentRoute}/onboarding/${participantUser._id}`
				);

				// Send email to all initial department assignments
				initialAssignment.forEach((assignment) => {
					if (assignment.email) {
						sendEmail(
							assignment.email,
							`Participant Referral Submitted – ${participantUser.name}`,
							emailContent
						);
					}
				});

				participantUser.sendingToDepartmentStatus = sendingToDepartmentStatus;
				participantUser.completionStatus.status = "Sent to department";
				participantUser.initialAssignment = initialAssignment;
			},
			finalAssign: ({ finalAssignment, assignedBy }) => {
				if (!finalAssignment) throw new Error("Final assignment is missing");

				if (!Array.isArray(participantUser.finalAssignments)) {
					participantUser.finalAssignments = [];
				}

				const deptRouteName = {
					"Direct Support": "direct-support",
					"Support Coordination": "support-coordination",
					"Plan Management": "plan-management"
				};

				const departmentRoute = deptRouteName[participantUser.serviceRequested];
				if (!departmentRoute) throw new Error("Invalid service requested");

				const formattedDate = formatDate(new Date());
				const referralSentToDepartmentDate = formatDate(
					participantUser?.sendingToDepartmentStatus?.dateSent
				);

				const emailContent = emailTemplates.reassignToDepartmentEmail(
					finalAssignment.name,
					assignedBy,
					participantUser.name,
					formattedDate,
					referralSentToDepartmentDate,
					`${process.env.DECENT_CARE_PORTAL_URL}/${departmentRoute}/onboarding/${participantUser._id}`
				);

				// Send email to reassigned member
				sendEmail(
					finalAssignment.email,
					`Referral Reassigned – ${participantUser.name}`,
					emailContent
				);

				participantUser.finalAssignments.push({
					_id: finalAssignment._id,
					name: finalAssignment.name,
					email: finalAssignment.email,
					position: finalAssignment.position,
					permissionLevel: finalAssignment.permissionLevel,
					employeeId: finalAssignment.employeeId,
					assignedBy: assignedBy,
					assignedDate: new Date()
				});
			},
			finalIntakeAssign: ({ finalIntakeAssignment, assignedBy }) => {
				if (!finalIntakeAssignment) throw new Error("Final intake assignment is missing");

				// Format the referral date
				const formattedDate = formatDate(participantUser?.referralSendingStatus?.dateSent);

				// Generate email content
				const emailContent = emailTemplates.reassignToIntakeEmail(
					participantUser.name,
					participantUser.referralSource || "Not Provided",
					participantUser.createdFromDepartment || "Not Provided",
					formattedDate,
					`${process.env.DECENT_CARE_PORTAL_URL}/intake/profile/${participantUser._id}`,
					assignedBy
				);

				// Send email to all initial intake assignments
				sendEmail(
					finalIntakeAssignment.email,
					`You are reassigned to a New Internal Participant Referral – ${participantUser.name}`,
					emailContent
				);

				participantUser.finalIntakeAssignment = finalIntakeAssignment;
				participantUser.finalIntakeAssignment.assignedBy = assignedBy;
				participantUser.finalIntakeAssignment.assignedDate = new Date();
			},
			updateTaskList: ({ taskList }) => {
				if (!taskList) throw new Error("Task list is missing");

				// Calculate progress using the new function
				const taskCompletionPercentage = calculateTaskProgress(taskList);
				participantUser.taskCompletionPercentage = taskCompletionPercentage;

				participantUser.taskList = taskList;
			},
			updateAllergiesDetails: ({ taskList, allergiesDetails }) => {
				if (!taskList || !allergiesDetails) throw new Error("Task list or allergy data is missing");
				participantUser.directSupports = participantUser.directSupports || {};

				const taskCompletionPercentage = calculateTaskProgress(taskList);
				participantUser.taskCompletionPercentage = taskCompletionPercentage;

				participantUser.taskList = taskList;
				participantUser.directSupports.allergiesDetails = allergiesDetails;
			},
			updateDiabetesDetails: ({ taskList, diabetesDetails }) => {
				if (!taskList || !diabetesDetails) throw new Error("Task list or diabetes data is missing");
				participantUser.directSupports = participantUser.directSupports || {};

				const taskCompletionPercentage = calculateTaskProgress(taskList);
				participantUser.taskCompletionPercentage = taskCompletionPercentage;

				participantUser.taskList = taskList;
				participantUser.directSupports.diabetesDetails = diabetesDetails;
			},
			updateReferralStatus: ({ referralStatus, referralHandledBy }) => {
				if (!referralStatus || !referralHandledBy) {
					throw new Error("Referral status and handled by are required");
				}
				participantUser.referralStatus = referralStatus;
				participantUser.referralHandledBy = referralHandledBy;
				participantUser.referralSource = "Internal";
				participantUser.referralHandledOn = new Date();
			},
			declineProspect: ({ decliningReason, referralHandledBy, referralStatus }) => {
				if (!decliningReason || !referralHandledBy) {
					throw new Error("Decline reason and handled by are required");
				}
				participantUser.referralStatus = referralStatus;
				participantUser.referralHandledBy = referralHandledBy;
				participantUser.referralHandledOn = new Date();
				participantUser.decliningReason = decliningReason;
			},
			updateCommenceStatus: ({ commenceDoneBy }) => {
				if (!commenceDoneBy) {
					throw new Error("Commence done by are required");
				}
				participantUser.completionStatus.status = "Service commenced";
				participantUser.commenceStatus.commenceDoneBy = commenceDoneBy;
				participantUser.commenceStatus.commenceDoneOn = new Date();
			},

			addComment: async ({ comment }) => {
				const commentId = Date.now();
				const time = new Date().toLocaleString();

				// Push the comment into participant's comments
				participantUser.comments.push({
					...comment,
					comment_id: commentId, // Generate unique ID
					time,
					replies: [],
					mentions: comment.mentions || []
				});

				// Send email notifications to mentioned users
				if (comment.mentions && comment.mentions.length > 0) {
					const emailPromises = comment.mentions.map((mention) => {
						const emailContent = emailTemplates.addCommentEmail(
							mention.name,
							comment.name,
							formatDate(new Date()),
							participantUser.name,
							comment.comment,
							`${process.env.DECENT_CARE_PORTAL_URL}/${mention.url}/${participantUser._id}`
						);
						// Send email to all mentioned users
						return sendEmail(mention.email, `You’ve Been Mentioned in a Comment `, emailContent);
					});

					// Wait for all emails to be sent
					await Promise.all(emailPromises);
				}
			},
			addReply: ({ comment_id, reply, intake_id, repliedBy }) => {
				// Recursively add the reply to the comment
				addReply(participantUser.comments, comment_id, reply, intake_id, repliedBy);
			},
			updateMedicalStaffList: ({ medicalStaffList }) => {
				if (!medicalStaffList || !Array.isArray(medicalStaffList)) {
					throw new Error("Medical staff list is required");
				}
				participantUser.directSupports.medicalStaffIds = medicalStaffList;
			},
			updateBSPStaffList: ({ BSPStaffList }) => {
				if (!BSPStaffList || !Array.isArray(BSPStaffList)) {
					throw new Error("Medical staff details are required");
				}
				participantUser.directSupports.BSPStaffIds = BSPStaffList;
			},
			updateInvoiceList: ({ invoices, completedPercentage, anyInvoiceNotReceived }) => {
				if (!invoices || !Array.isArray(invoices)) {
					throw new Error("Updated invoices are required");
				}
				participantUser.invoices = invoices;
				participantUser.anyInvoiceNotReceived = anyInvoiceNotReceived;
				participantUser.invoiceProgress = completedPercentage;
			},
			initialUpdate: async ({ data }) => {
				// Update participantUser document with the new data
				Object.keys(data).forEach((key) => {
					participantUser[key] = data[key];
				});
			}
		};

		// Execute the appropriate handler
		const handler = updateHandlers[type];
		if (!handler) {
			return res.status(400).send({ message: "Invalid type of update" });
		}

		handler(updateData);
		await participantUser.save();

		return res.status(200).send({
			message: `Updated participant details for type: ${type}`,
			participant: participantUser
		});
	} catch (error) {
		console.error("Error updating participant:", error.message);
		return res.status(400).send({ message: error.message });
	}
};

// Delete a participant
const deleteParticipant = async (req, res) => {
	try {
		const { userId } = req.body;
		const { hasPermission } = await hasRequiredAccess(userId, "Intake Department");

		if (!hasPermission) {
			return res.status(403).send({
				message: "You do not have permission to create a participant"
			});
		}

		const participant = await ParticipantUserModel.findByIdAndDelete(req.params.id);

		if (!participant) {
			return res.status(404).json({ message: "Participant not found" });
		}

		res.status(200).json({ message: "Participant deleted successfully" });
	} catch (error) {
		res.status(500).json({ message: "Error deleting participant", error: error.message });
	}
};

module.exports = {
	createParticipant,
	updateParticipant,
	deleteParticipant,
	getParticipants,
	getParticipant
};
