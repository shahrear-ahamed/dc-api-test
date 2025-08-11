const mongoose = require("mongoose");
const { StatusCodes } = require("http-status-codes");
const Ticket = require("../ticket/ticket.model");
const { NoteBook } = require("./notebook.model");
const ParticipantProfile = require("../participant-profile/participant-profile.model");
const catchAsync = require("@src/shared/catchAsync");
const sendResponse = require("@src/shared/sendResponse");
const getNoteModel = require("@src/utils/getNoteModel");
const { getDocumentType } = require("@src/utils/fileStorage");
const { findClient, createLookoutNotebook } = require("@src/utils/LookoutApi");
const { formatNoteForLookout } = require("@src/utils/formatNoteForLookout");
const { sendEmail } = require("@src/utils/email");
const log = require("@src/utils/log");

const { Types } = mongoose;

const createNotebook = catchAsync(async (req, res) => {
	const session = await mongoose.startSession();

	// others
	const { participantId } = req.params;
	const authorId = req.user._id;

	try {
		session.startTransaction();

		// check the participant id is valid as mongoose object id or not
		if (!Types.ObjectId.isValid(participantId)) {
			await session.abortTransaction();
			session.endSession();
			return sendResponse(res, {
				statusCode: StatusCodes.BAD_REQUEST,
				success: false,
				message: "Invalid participant ID"
			});
		}

		const { noteType, ...restNoteData } = req.body;

		const noteData = { participantId, authorId, ...restNoteData };

		if (!noteType) {
			await session.abortTransaction();
			session.endSession();
			return sendResponse(res, {
				statusCode: StatusCodes.BAD_REQUEST,
				success: false,
				message: "Note type is required"
			});
		}

		const NoteModel = getNoteModel(noteType);

		if (!NoteModel) {
			await session.abortTransaction();
			session.endSession();
			return sendResponse(res, {
				statusCode: StatusCodes.BAD_REQUEST,
				success: false,
				message: "Note type is invalid"
			});
		}

		// Get participant profile to check plan status
		const currentParticipant = await ParticipantProfile.findById(participantId).select(
			"documentHub participantInformation planDetails lookoutId"
		);

		if (!currentParticipant) {
			await session.abortTransaction();
			session.endSession();
			return sendResponse(res, {
				statusCode: StatusCodes.NOT_FOUND,
				success: false,
				message: "Participant not found"
			});
		}

		const uploadedDocuments = [];

		if (req?.files?.length) {
			req.files.forEach((file) => {
				uploadedDocuments.push({
					documentName: noteData?.documentName || file.originalname,
					saveOnDocumentHub: noteData?.saveOnDocumentHub === "true",
					documentDescription: noteData?.documentDescription || "",
					documentUrl: file.key,
					documentType: getDocumentType(file.filename),
					source: "Notebook",
					size: file.size,
					hasExpiry: noteData?.hasExpiry === "true",
					expiryDate: noteData?.expiryDate || null,
					uploadedBy: req?.user?._id
				});
			});
		}

		// 1st create note ticket
		let ticketResponse = null;

		// Create a new ticket if followUp is requested
		const isFollowUpFlag = noteData.isFollowUp === true || noteData.isFollowUp === "true";

		const hasValidFollowUps = Array.isArray(noteData.followUps) && noteData.followUps.length > 0;

		if (isFollowUpFlag && hasValidFollowUps) {
			const ticketData = {
				priority: "Low",
				ticketName: `Notebook: ${noteType} Task`,
				linkTo: "Participant",
				participantId,
				source: "Notebook",
				followups:
					typeof noteData.followUps === "string"
						? JSON.parse(noteData.followUps)
						: noteData.followUps,
				createdBy: authorId
			};

			const newTicketInstance = new Ticket(ticketData);

			ticketResponse = await newTicketInstance.save({ session });
		}

		if (isFollowUpFlag && ticketResponse === null) {
			await session.abortTransaction();
			session.endSession();
		}

		const modifiedNotebook = {
			...noteData,
			followUps: ticketResponse?._id,
			documents: uploadedDocuments
		};

		const newNote = new NoteModel(modifiedNotebook);

		// FIRST: Always save to our system first
		const savedNote = await newNote.save({ session });

		// Store documents in document hub if requested
		if (modifiedNotebook.saveOnDocumentHub === ("true" || true)) {
			const { activePlanYear, shouldCreateNewPlan } = await getOrCreateActivePlanYear(
				currentParticipant,
				session
			);

			// Create new plan if needed
			if (shouldCreateNewPlan) {
				const newPlan = {
					planYear: activePlanYear,
					planStatus: "ACTIVE",
					planStartDate: new Date(),
					planEndDate: getNextPlanEndDate(activePlanYear),
					documents: []
				};

				await ParticipantProfile.findByIdAndUpdate(
					participantId,
					{
						$push: { documentHub: newPlan },
						// Update expired plans
						$set: {
							"documentHub.$[expiredPlan].planStatus": "EXPIRED"
						}
					},
					{
						session,
						arrayFilters: [
							{
								"expiredPlan.planEndDate": { $lt: new Date() },
								"expiredPlan.planStatus": "ACTIVE"
							}
						]
					}
				);
			}

			// Add documents to existing active plan
			const documentsToAdd = uploadedDocuments.map((doc) => ({
				documentName: doc.documentName,
				description: doc.documentDescription,
				documentUrl: doc.documentUrl,
				documentType: doc.documentType,
				source: doc.source,
				size: doc.size,
				hasExpiry: doc.hasExpiry,
				expiryDate: doc.expiryDate,
				uploadedBy: doc.uploadedBy
			}));

			await ParticipantProfile.findByIdAndUpdate(
				participantId,
				{
					$push: {
						"documentHub.$[activePlan].documents": { $each: documentsToAdd }
					}
				},
				{
					session,
					arrayFilters: [{ "activePlan.planYear": activePlanYear }]
				}
			);
		}

		// Helper function to convert values to boolean
		const toBoolean = (value) => {
			return String(value).trim().toLowerCase() === "true";
		};

		const addLookout = toBoolean(restNoteData?.addLookout);
		const pinNote = toBoolean(restNoteData?.pinNote);
		const shareNote = toBoolean(restNoteData?.shareNote);

		const lookoutResponse = {
			attempted: false,
			success: false,
			message: "Lookout integration not requested",
			lookoutId: null,
			searchPerformed: false,
			savedToLookout: false
		};

		// Handle Lookout integration if requested
		if (addLookout) {
			lookoutResponse.attempted = true;

			let lookoutId = currentParticipant.lookoutId;

			// If no lookoutId exists, search for the client
			if (!lookoutId) {
				try {
					const participantName = `${currentParticipant.participantInformation?.firstName || ""} ${
						currentParticipant.participantInformation?.lastName || ""
					}`.trim();

					if (!participantName) {
						lookoutResponse.message = "Participant name not available for Lookout search";
					} else {
						const searchResult = await findClient(participantName);
						lookoutResponse.searchPerformed = true;

						if (searchResult.success && searchResult.clients.length === 1) {
							lookoutId = searchResult.clients[0].uuid;

							// Update participant with found lookoutId
							await ParticipantProfile.findByIdAndUpdate(
								participantId,
								{ lookoutId: lookoutId },
								{ session }
							);

							lookoutResponse.lookoutId = lookoutId;
							lookoutResponse.message = "Client found in Lookout and ID updated";
						} else if (searchResult.success && searchResult.clients.length === 0) {
							lookoutResponse.message = "No client found in Lookout with that name";
						} else if (searchResult.success && searchResult.clients.length > 1) {
							lookoutResponse.message = `Multiple clients found in Lookout (${searchResult.clients.length}), manual selection required`;
						} else {
							lookoutResponse.message = `Lookout search failed: ${searchResult.message}`;
						}
					}
				} catch (error) {
					lookoutResponse.message = `Error searching Lookout: ${error.message}`;
				}
			} else {
				lookoutResponse.lookoutId = lookoutId;
				lookoutResponse.message = "Using existing Lookout ID";
			}

			// If we have a lookoutId, try to save to Lookout
			if (lookoutId) {
				try {
					const lookoutContent = formatNoteForLookout(savedNote, noteType);

					const lookoutData = {
						title: `DC-PORTAL: ${noteType}`,
						note_type: "progress",
						content: lookoutContent,
						shared: shareNote,
						pinned: pinNote
					};

					const createResult = await createLookoutNotebook({
						clientId: lookoutId,
						notebookData: { data: lookoutData }
					});

					if (createResult.success) {
						lookoutResponse.success = true;
						lookoutResponse.savedToLookout = true;
						lookoutResponse.lookoutNoteId = createResult.id;
						lookoutResponse.message = "Successfully saved to Lookout system";
					} else {
						lookoutResponse.message = `Failed to save to Lookout: ${
							createResult.message || "Unknown error"
						}`;
					}
				} catch (error) {
					lookoutResponse.message = `Failed to save to Lookout: ${error.message}`;
				}
			}
		}

		// Populate the saved note
		await savedNote.populate([
			{
				path: "participantId",
				select:
					"participantInformation.firstName participantInformation.lastName participantInformation.email participantInformation.phoneNumber"
			},
			{
				path: "authorId",
				select: "name position avatar"
			},
			{
				path: "followUps",
				select: "followups -_id"
			},
			{
				path: "otherStaffIds",
				select: "name avatar"
			}
		]);

		await session.commitTransaction();
		session.endSession();

		// Prepare response data - only include followups for tickets
		const responseData = {
			savedNote,
			lookout: lookoutResponse
		};

		return sendResponse(res, {
			statusCode: 201,
			success: true,
			message: "Notebook created successfully",
			data: responseData
		});
	} catch (error) {
		await session.abortTransaction();
		session.endSession();

		return sendResponse(res, {
			statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
			success: false,
			message: error?.message || "Error creating note"
		});
	}
});

const getAllNotebooksOfAParticipant = catchAsync(async (req, res) => {
	const { participantId } = req.params;

	if (!Types.ObjectId.isValid(participantId)) {
		return sendResponse(res, {
			statusCode: StatusCodes.BAD_REQUEST,
			success: false,
			message: "Invalid participant ID"
		});
	}

	const participant = await ParticipantProfile.findById(participantId);
	if (!participant) {
		return sendResponse(res, {
			statusCode: 404,
			success: false,
			message: "Participant not found"
		});
	}

	try {
		const {
			authorId,
			noteType,
			page = 1,
			limit = 10,
			sortBy = "createdAt",
			sortOrder = "desc",
			dateFrom,
			dateTo,
			hasAttachment,
			hasFollowups
		} = req.query;

		const limitNumber = Number(limit) || 10;
		const currentPage = Number(page) || 1;

		const startDate = dateFrom ? new Date(`${dateFrom}T00:00:00.000Z`) : null;
		const endDate = dateTo ? new Date(`${dateTo}T23:59:59.999Z`) : null;

		const buildBaseMatchQuery = () => {
			const match = {
				participantId: new mongoose.Types.ObjectId(participantId)
			};

			if (authorId) match.authorId = new mongoose.Types.ObjectId(authorId);
			if (noteType) match.noteType = noteType.replace(/\+/g, " ");
			if (hasAttachment === "true") match["documents.0"] = { $exists: true };

			if (startDate || endDate) {
				match.createdAt = {};
				if (startDate) match.createdAt.$gte = startDate;
				if (endDate) match.createdAt.$lte = endDate;
			}

			return match;
		};

		const pipeline = [
			{ $match: buildBaseMatchQuery() },

			// Populate author
			{
				$lookup: {
					from: "users",
					localField: "authorId",
					foreignField: "_id",
					as: "author",
					pipeline: [{ $project: { name: 1, email: 1, position: 1, avatar: 1 } }]
				}
			},

			// Populate notifiedStaffIds
			{
				$lookup: {
					from: "profiles",
					localField: "notifiedStaffIds",
					foreignField: "_id",
					as: "notifiedStaffIds",
					pipeline: [{ $project: { firstName: 1, lastName: 1 } }]
				}
			},

			// Populate otherStaffIds
			{
				$lookup: {
					from: "users",
					localField: "otherStaffIds",
					foreignField: "_id",
					as: "otherStaffIds",
					pipeline: [{ $project: { name: 1, avatar: 1 } }]
				}
			},

			// ====== COMMENT POPULATION START ======
			// Lookup all unique comment user IDs
			{
				$lookup: {
					from: "users",
					localField: "comments.user",
					foreignField: "_id",
					as: "commentUsers",
					pipeline: [{ $project: { name: 1, avatar: 1 } }]
				}
			},
			// Lookup all unique mention IDs
			{
				$lookup: {
					from: "users",
					localField: "comments.mentions",
					foreignField: "_id",
					as: "mentionUsers",
					pipeline: [{ $project: { name: 1, avatar: 1 } }]
				}
			},
			// Lookup all unique reply user IDs
			{
				$lookup: {
					from: "users",
					localField: "comments.replies.user",
					foreignField: "_id",
					as: "replyUsers",
					pipeline: [{ $project: { name: 1, avatar: 1 } }]
				}
			},
			// Merge populated data into comments
			{
				$set: {
					comments: {
						$map: {
							input: "$comments",
							as: "comment",
							in: {
								$mergeObjects: [
									"$$comment",
									{
										user: {
											$arrayElemAt: [
												{
													$filter: {
														input: "$commentUsers",
														as: "cu",
														cond: { $eq: ["$$cu._id", "$$comment.user"] }
													}
												},
												0
											]
										},
										mentions: {
											$map: {
												input: "$$comment.mentions",
												as: "mentionId",
												in: {
													$arrayElemAt: [
														{
															$filter: {
																input: "$mentionUsers",
																as: "mu",
																cond: { $eq: ["$$mu._id", "$$mentionId"] }
															}
														},
														0
													]
												}
											}
										},
										replies: {
											$map: {
												input: "$$comment.replies",
												as: "reply",
												in: {
													$mergeObjects: [
														"$$reply",
														{
															user: {
																$arrayElemAt: [
																	{
																		$filter: {
																			input: "$replyUsers",
																			as: "ru",
																			cond: { $eq: ["$$ru._id", "$$reply.user"] }
																		}
																	},
																	0
																]
															}
														}
													]
												}
											}
										}
									}
								]
							}
						}
					}
				}
			},
			// Remove temporary arrays
			{ $unset: ["commentUsers", "mentionUsers", "replyUsers"] },
			// ====== COMMENT POPULATION END ======

			{ $unwind: { path: "$author", preserveNullAndEmptyArrays: true } },

			// Lookup followUpTicket
			{
				$lookup: {
					from: "tickets",
					localField: "followUps",
					foreignField: "_id",
					as: "followUpTicket"
				}
			},
			{ $unwind: { path: "$followUpTicket", preserveNullAndEmptyArrays: true } }
		];

		if (hasFollowups === "true") {
			pipeline.push({
				$match: { "followUpTicket.followups.0": { $exists: true } }
			});
		}

		pipeline.push(
			{ $sort: { [sortBy]: sortOrder === "desc" ? -1 : 1 } },
			{ $skip: (currentPage - 1) * limitNumber },
			{ $limit: limitNumber },
			{
				$addFields: {
					followUps: {
						$cond: {
							if: { $ne: ["$followUpTicket", null] },
							// biome-ignore lint/suspicious/noThenProperty: <aggregation>
							then: "$followUpTicket.followups",
							else: []
						}
					},
					authorId: "$author"
				}
			},
			{ $project: { followUpTicket: 0, author: 0 } }
		);

		const notes = await NoteBook.aggregate(pipeline);

		let totalCount;
		if (hasFollowups === "true") {
			const countPipeline = [
				{ $match: buildBaseMatchQuery() },
				{
					$lookup: {
						from: "tickets",
						localField: "followUps",
						foreignField: "_id",
						as: "followUpTicket"
					}
				},
				{ $unwind: { path: "$followUpTicket", preserveNullAndEmptyArrays: true } },
				{ $match: { "followUpTicket.followups.0": { $exists: true } } },
				{ $count: "total" }
			];

			const countResult = await NoteBook.aggregate(countPipeline);
			totalCount = countResult.length ? countResult[0].total : 0;
		} else {
			totalCount = await NoteBook.countDocuments(buildBaseMatchQuery());
		}

		return sendResponse(res, {
			statusCode: StatusCodes.OK,
			success: true,
			message: "Notebook retrieved successfully",
			data: notes,
			meta: {
				currentPage,
				totalPages: Math.ceil(totalCount / limitNumber),
				totalCount,
				limit: limitNumber
			}
		});
	} catch (error) {
		console.error("Error in getAllNotebooksOfAParticipant:", error);
		return sendResponse(res, {
			statusCode: 500,
			success: false,
			message: error.message || "Error fetching notes"
		});
	}
});

// Additional helper functions for better notebook management
const getNotebookById = catchAsync(async (req, res) => {
	const { id, participantId } = req.params;

	// check the participant id is valid as mongoose object id or not
	if (!Types.ObjectId.isValid(participantId) || !Types.ObjectId.isValid(id)) {
		return sendResponse(res, {
			statusCode: 400,
			success: false,
			message: "Invalid participant or notebook id"
		});
	}

	const notebook = await NoteBook.findById(id).populate([
		{
			path: "participantId",
			select:
				"participantInformation.firstName participantInformation.lastName participantInformation.email participantInformation.phoneNumber"
		},
		{
			path: "authorId",
			select: "name position avatar"
		},
		{
			path: "viewedBy.user",
			select: "_id name email avatar"
		}
	]);

	if (!notebook) {
		return sendResponse(res, {
			statusCode: 404,
			success: false,
			message: "Notebook not found"
		});
	}

	sendResponse(res, {
		statusCode: 200,
		success: true,
		message: "Notebook retrieved successfully",
		data: notebook
	});
});

const recordNotebookView = async (req, res) => {
	try {
		const notebookId = req.params.id;
		const userId = req.user._id;
		console.log("Recording notebook view for user:", userId);
		console.log("Notebook ID:", notebookId);

		const notebook = await NoteBook.findById(notebookId);

		if (!notebook) {
			return res.status(404).json({ message: "Notebook not found" });
		}

		const alreadyViewed = notebook.viewedBy.some(
			(entry) => entry.user.toString() === userId.toString()
		);

		if (!alreadyViewed) {
			notebook.viewedBy.push({ user: userId });
			await notebook.save();
		}

		res.status(200).json({ message: "View recorded" });
	} catch (error) {
		console.error("Error recording notebook view:", error);
		res.status(500).json({ message: "Server error" });
	}
};

// add comment
const addComment = async (req, res) => {
	try {
		const { notebookId } = req.params;
		const { comment, participantId, mentions = [] } = req.body;
		const user = req.user;

		// check the participant id is valid as mongoose object id or not
		if (!Types.ObjectId.isValid(participantId)) {
			return sendResponse(res, {
				statusCode: StatusCodes.BAD_REQUEST,
				success: false,
				message: "Invalid participant ID"
			});
		}

		if (!mongoose.isValidObjectId(notebookId)) {
			return sendResponse(res, {
				statusCode: StatusCodes.BAD_REQUEST,
				success: false,
				message: "Invalid ticket ID",
				data: null
			});
		}

		if (!comment || comment.trim().length === 0) {
			return sendResponse(res, {
				statusCode: StatusCodes.BAD_REQUEST,
				success: false,
				message: "Comment is required",
				data: null
			});
		}

		const notebook = await NoteBook.findOne({ _id: notebookId, participantId });

		if (!notebook)
			return sendResponse(res, {
				statusCode: StatusCodes.NOT_FOUND,
				success: false,
				message: "Note not found",
				data: null
			});

		// Prepare new comment object with authenticated user info
		const newComment = {
			user: user._id,
			comment: comment.trim(),
			mentions,
			replies: []
		};

		notebook.comments.push(newComment);
		await notebook.save();

		sendResponse(res, {
			statusCode: StatusCodes.CREATED,
			success: true,
			message: "Comment added",
			data: newComment
		});
	} catch (err) {
		log.error(err);
		sendResponse(res, {
			statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
			success: false,
			message: err.message || "Server error",
			data: null
		});
	}
};

const addReply = async (req, res) => {
	try {
		const { notebookId, cid } = req.params;
		const { comment: userComment, participantId } = req.body;
		const user = req.user;

		if (!participantId) {
			return sendResponse(res, {
				statusCode: StatusCodes.BAD_REQUEST,
				success: false,
				message: "Participant id must be required",
				data: null
			});
		}

		if (!userComment || userComment.trim() === "") {
			return sendResponse(res, {
				statusCode: StatusCodes.BAD_REQUEST,
				success: false,
				message: "Reply message is required",
				data: null
			});
		}

		if (!user || !user._id) {
			return sendResponse(res, {
				statusCode: StatusCodes.UNAUTHORIZED,
				success: false,
				message: "Unauthorized",
				data: null
			});
		}

		// Fetch notebook with necessary populates to access emails and names
		const notebook = await NoteBook.findOne({ _id: notebookId, participantId }).populate([
			{ path: "comments.usr", select: "name email" },
			{ path: "comments.mentions", select: "name email" }
		]);

		if (!notebook) {
			return sendResponse(res, {
				statusCode: StatusCodes.NOT_FOUND,
				success: false,
				message: "NoteBook not found with participant id",
				data: null
			});
		}

		// Find the comments
		const comment = notebook.comments.find((c) => c._id.toString() === cid);
		if (!comment) {
			return sendResponse(res, {
				statusCode: StatusCodes.NOT_FOUND,
				success: false,
				message: "Comment not found",
				data: null
			});
		}

		// Prepare new reply
		const newReply = {
			user: user._id,
			comment: userComment.trim()
		};

		// Add reply to that comment
		comment.replies.push(newReply);

		// Prepare email recipients: commentUser + mentions except the replier
		const emailRecipients = [
			comment.commentUser?.email,
			...comment.mentions
				.filter((mention) => mention._id.toString() !== user._id.toString())
				.map((mention) => mention.email)
		].filter(Boolean); // remove undefined

		const uniqueRecipients = [...new Set(emailRecipients)];

		if (uniqueRecipients.length) {
			const mailPromises = uniqueRecipients.map((recipient) => {
				const mailOptions = {
					from: process.env.GMAIL_USER_ACCOUNT,
					to: recipient,
					subject: "You've received a reply on a comment in a ticket",
					html: `
			<div style="font-family: Arial, sans-serif; padding: 20px; line-height: 1.6;">
			  <h2 style="color: #4CAF50;">New Reply Notification</h2>
			  <p><strong>${user.name}</strong> replied:</p>
			  <blockquote style="background: #f9f9f9; padding: 15px; border-left: 4px solid #4CAF50; margin: 10px 0;">
				${userComment.trim()}
			  </blockquote>
			  <p>On the following comment:</p>
			  <blockquote style="background: #f1f1f1; padding: 15px; border-left: 4px solid #2196F3; margin: 10px 0;">
				${comment.comment}
			  </blockquote>
			  <p>View the details <a href="${process.env.PORTAL_URL}/${participantId}/notebooks/${notebookId}/comments/${cid}/replies" style="color: #4CAF50; text-decoration: none;">here</a>.</p>
			  
			</div>
		  `
				};
				return sendEmail(mailOptions);
			});
			Promise.all(mailPromises).catch((err) => log.error("Error sending emails:", err));
		}

		await notebook.save();

		return sendResponse(res, {
			statusCode: StatusCodes.CREATED,
			success: true,
			message: "Reply added",
			data: null
		});
	} catch (err) {
		log.error(err);
		return sendResponse(res, {
			statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
			success: false,
			message: err.message || "Server error",
			data: null
		});
	}
};

module.exports = {
	createNotebook,
	getAllNotebooksOfAParticipant,
	getNotebookById,
	recordNotebookView,
	addComment,
	addReply
};

// Helper function to get or create active plan year
async function getOrCreateActivePlanYear(participant) {
	const currentDate = new Date();

	// Find active plan that hasn't expired
	const activePlan = participant.documentHub?.find(
		(hub) => hub.planStatus === "ACTIVE" && (!hub.planEndDate || hub.planEndDate > currentDate)
	);

	if (activePlan) {
		// Check if plan is about to expire (within 7 days)
		if (
			activePlan.planEndDate &&
			activePlan.planEndDate <= new Date(currentDate.getTime() + 7 * 24 * 60 * 60 * 1000)
		) {
			// Plan is expiring soon, create new plan year
			const newPlanYear = generateNextPlanYear(activePlan.planYear);
			return { activePlanYear: newPlanYear, shouldCreateNewPlan: true };
		}

		return { activePlanYear: activePlan.planYear, shouldCreateNewPlan: false };
	}

	// No active plan found, create new one
	const newPlanYear = generateCurrentPlanYear();
	return { activePlanYear: newPlanYear, shouldCreateNewPlan: true };
}

// Helper function to generate current plan year
function generateCurrentPlanYear() {
	const currentYear = new Date().getFullYear();
	return `${currentYear}-${currentYear + 1}`;
}

// Helper function to generate next plan year
function generateNextPlanYear(currentPlanYear) {
	const yearMatch = currentPlanYear.match(/^(\d{4})(?:-(\d{4}))?$/);
	if (!yearMatch) {
		return generateCurrentPlanYear();
	}

	const startYear = parseInt(yearMatch[1]);
	const endYear = yearMatch[2] ? parseInt(yearMatch[2]) : startYear;

	const newStartYear = endYear + 1;
	return `${newStartYear}-${newStartYear + 1}`;
}

// Helper function to calculate next plan end date
function getNextPlanEndDate(planYear) {
	const yearMatch = planYear.match(/^(\d{4})(?:-(\d{4}))?$/);
	if (!yearMatch) {
		return new Date(new Date().getFullYear() + 1, 11, 31); // End of next year
	}

	const endYear = yearMatch[2] ? parseInt(yearMatch[2]) : parseInt(yearMatch[1]);
	return new Date(endYear, 11, 31); // December 31st of end year
}
