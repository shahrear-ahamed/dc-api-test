const { NoteBook } = require("../model/NoteBook");
const ParticipantProfile = require("../model/ParticipantProfile");
const catchAsync = require("../../shared/catchAsync");
const sendResponse = require("../../shared/sendResponse");
const { getDocumentType } = require("../../utils/fileStorage");
const getNoteModel = require("../../utils/getNoteModel");
const mongoose = require("mongoose");
const { findClient, createLookoutNotebook } = require("../../utils/LookoutApi");
const { formatNoteForLookout } = require("../../utils/formatNoteForLookout");
const Ticket = require("../model/Tickets");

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
				statusCode: 400,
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
				statusCode: 400,
				success: false,
				message: "Note type is required"
			});
		}

		const NoteModel = getNoteModel(noteType);

		if (!NoteModel) {
			await session.abortTransaction();
			session.endSession();
			return sendResponse(res, {
				statusCode: 400,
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
				statusCode: 404,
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
			statusCode: 500,
			success: false,
			message: error?.message || "Error creating note"
		});
	}
});

const getAllNotebooksOfAParticipant = catchAsync(async (req, res) => {
	const { participantId } = req.params;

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
				...(participantId &&
					mongoose.Types.ObjectId.isValid(participantId) && {
						participantId: new mongoose.Types.ObjectId(participantId)
					}),
				...(authorId && { authorId: new mongoose.Types.ObjectId(authorId) }),
				...(noteType && { noteType: noteType.replace(/\+/g, " ") }),
				...(hasAttachment === "true" && { "documents.0": { $exists: true } })
			};

			// Handle date range properly
			if (startDate || endDate) {
				match.createdAt = {};
				if (startDate) match.createdAt.$gte = startDate;
				if (endDate) match.createdAt.$lte = endDate;
			}

			return match;
		};

		// Build the aggregation pipeline
		const pipeline = [
			{
				$match: buildBaseMatchQuery()
			},
			{
				$lookup: {
					from: "users",
					localField: "authorId",
					foreignField: "_id",
					as: "author",
					pipeline: [
						{
							$project: {
								name: 1,
								email: 1,
								position: 1,
								avatar: 1
							}
						}
					]
				}
			},
			{
				$lookup: {
					from: "profiles",
					localField: "notifiedStaffIds",
					foreignField: "_id",
					as: "notifiedStaffIds",
					pipeline: [{ $project: { firstName: 1, lastName: 1 } }]
				}
			},
			{
				$lookup: {
					from: "users",
					localField: "otherStaffIds",
					foreignField: "_id",
					as: "otherStaffIds",
					pipeline: [{ $project: { name: 1, avatar: 1 } }]
				}
			},
			{
				$unwind: {
					path: "$author",
					preserveNullAndEmptyArrays: true
				}
			},
			{
				$lookup: {
					from: "tickets",
					localField: "followUps",
					foreignField: "_id",
					as: "followUpTicket"
				}
			},
			{
				$unwind: {
					path: "$followUpTicket",
					preserveNullAndEmptyArrays: true
				}
			}
		];

		// Add followups filter if needed
		if (hasFollowups === "true") {
			pipeline.push({
				$match: {
					"followUpTicket.followups.0": { $exists: true }
				}
			});
		}

		// Add sorting, pagination, and projection
		pipeline.push(
			{
				$sort: {
					[sortBy]: sortOrder === "desc" ? -1 : 1
				}
			},
			{
				$skip: (page - 1) * limitNumber
			},
			{
				$limit: limitNumber
			},
			{
				$addFields: {
					// Replace the followUps ObjectId with the actual followups array from the ticket
					followUps: {
						$cond: {
							if: { $ne: ["$followUpTicket", null] },
							// biome-ignore lint/suspicious/noThenProperty: MongoDB aggregation syntax requires 'then' keyword
							then: "$followUpTicket.followups",
							else: []
						}
					},
					// Replace authorId with populated author object
					authorId: "$author"
				}
			},
			{
				$project: {
					participantId: 0,
					followUpTicket: 0, // Remove the full ticket object
					author: 0 // Remove the temporary author field
				}
			}
		);

		const notes = await NoteBook.aggregate(pipeline);

		// Calculate total count with proper filtering
		let totalCount;

		if (hasFollowups === "true") {
			// For followups filtering, we need to use aggregation to count
			const countPipeline = [
				{
					$match: buildBaseMatchQuery()
				},
				{
					$lookup: {
						from: "tickets",
						localField: "followUps",
						foreignField: "_id",
						as: "followUpTicket"
					}
				},
				{
					$unwind: {
						path: "$followUpTicket",
						preserveNullAndEmptyArrays: true
					}
				},
				{
					$match: {
						"followUpTicket.followups.0": { $exists: true }
					}
				},
				{
					$count: "total"
				}
			];

			const countResult = await NoteBook.aggregate(countPipeline);
			totalCount = countResult.length > 0 ? countResult[0].total : 0;
		} else {
			// For simple cases, use countDocuments
			const countQuery = buildBaseMatchQuery();

			totalCount = await NoteBook.countDocuments(countQuery);
		}

		sendResponse(res, {
			statusCode: 200,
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
		sendResponse(res, {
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

module.exports = {
	createNotebook,
	getAllNotebooksOfAParticipant,
	getNotebookById,
	recordNotebookView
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
