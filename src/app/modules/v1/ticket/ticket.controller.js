const { StatusCodes } = require("http-status-codes");
const Ticket = require("./ticket.model");
const { Types, isValidObjectId } = require("mongoose");
const catchAsync = require("@src/shared/catchAsync");
const { getDocumentType } = require("@src/utils/fileStorage");
const sendResponse = require("@src/shared/sendResponse");
const { sendEmail } = require("@src/utils/email");
const log = require("@src/utils/log");

const createTicket = catchAsync(async (req, res) => {
	const reqData = req.body;
	const createdBy = req.user._id;

	try {
		const createData = { createdBy, ...reqData };
		const uploadedDocuments = [];

		if (req?.files?.length) {
			req.files.forEach((file) => {
				uploadedDocuments.push({
					documentName: createData?.documentName || file.originalname,
					saveOnDocumentHub: createData?.saveOnDocumentHub === "true",
					documentDescription: createData?.documentDescription || "",
					documentUrl: file.key,
					documentType: getDocumentType(file.filename),
					source: "Ticket",
					size: file.size,
					hasExpiry: createData?.hasExpiry === "true",
					expiryDate: createData?.expiryDate || null,
					uploadedBy: req?.user?._id
				});
			});
		}

		const modifiedTicket = {
			...createData,
			documents: uploadedDocuments
		};

		let checkFollowups = createData.followups;

		// If followups is a string, attempt to parse it
		if (typeof checkFollowups === "string") {
			try {
				checkFollowups = JSON.parse(checkFollowups);
			} catch (_err) {
				return sendResponse(res, {
					statusCode: StatusCodes.BAD_REQUEST,
					success: false,
					message: "Invalid followups format. Must be valid JSON string."
				});
			}
		}

		// Only assign if it's a valid array
		if (Array.isArray(checkFollowups) && checkFollowups.length > 0) {
			modifiedTicket.followups = checkFollowups;

			// Extract assignedTo values from followups where isAssigned is true
			const assignedToList = checkFollowups
				.filter((follow) => follow.isAssigned === true && follow.assignedTo)
				.map((follow) => follow.assignedTo);

			// Optionally remove duplicates
			modifiedTicket.assignedTo = [...new Set(assignedToList)];
		}

		const ticket = new Ticket(modifiedTicket);
		const result = await ticket.save();

		sendResponse(res, {
			statusCode: StatusCodes.CREATED, // 201
			success: true,
			message: "Ticket created successfully",
			data: result
		});
	} catch (error) {
		sendResponse(res, {
			statusCode: StatusCodes.INTERNAL_SERVER_ERROR, // 500
			success: false,
			message: error.message || "Something went wrong while creating ticket",
			data: error
		});
	}
});

const getAllTickets = catchAsync(async (req, res) => {
	try {
		const {
			page = 1,
			limit = 10,
			sortBy,
			sortOrder = "desc",
			dateFrom,
			dateTo,
			priority,
			assignees,
			document,
			followups,
			isIssue,
			completed
		} = req.query;

		const matchStage = {};

		if (priority) {
			matchStage.priority = priority;
		}

		if (document === "true") {
			matchStage["documents.0"] = { $exists: true };
		}

		if (followups === "true") {
			matchStage["followups.0"] = { $exists: true };
		}

		if (isIssue === "true") {
			matchStage.isIssue = true;
		}

		if (dateFrom || dateTo) {
			matchStage.createdAt = {};
			if (dateFrom) matchStage.createdAt.$gte = new Date(dateFrom);
			if (dateTo) matchStage.createdAt.$lte = new Date(dateTo);
		}

		// FIXED: Add assignees filter at the document level, not after unwind
		if (assignees) {
			const assigneeIds = assignees.split(",").map((id) => {
				return Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : id;
			});

			matchStage.$or = [
				{ "followups.assignedTo": { $in: assigneeIds } },
				{ "followups.completedBy": { $in: assigneeIds } }
			];
		}

		const skip = (parseInt(page) - 1) * parseInt(limit);
		const sortStage = {
			[sortBy?.trim() ? sortBy.trim() : "createdAt"]: sortOrder === "desc" ? -1 : 1
		};

		// Build the aggregation pipeline
		const pipeline = [
			{ $match: matchStage },

			// Unwind followups for lookup operations
			{ $unwind: { path: "$followups", preserveNullAndEmptyArrays: true } },

			// Lookup assigned user details
			{
				$lookup: {
					from: "users",
					localField: "followups.assignedTo",
					foreignField: "_id",
					as: "followupsUser"
				}
			},

			// Lookup completed by user details
			{
				$lookup: {
					from: "users",
					localField: "followups.completedBy",
					foreignField: "_id",
					as: "completedByUser"
				}
			},

			// Lookup createdBy user details for followups
			{
				$lookup: {
					from: "users",
					localField: "followups.createdBy",
					foreignField: "_id",
					as: "createdByUser"
				}
			},

			{
				$addFields: {
					"followups.assignedTo": {
						$cond: [
							{ $gt: [{ $size: "$followupsUser" }, 0] },
							{
								_id: { $arrayElemAt: ["$followupsUser._id", 0] },
								name: { $arrayElemAt: ["$followupsUser.name", 0] },
								avatar: { $arrayElemAt: ["$followupsUser.avatar", 0] }
							},
							null
						]
					},
					"followups.completedBy": {
						$cond: [
							{ $gt: [{ $size: "$completedByUser" }, 0] },
							{
								_id: { $arrayElemAt: ["$completedByUser._id", 0] },
								name: { $arrayElemAt: ["$completedByUser.name", 0] },
								avatar: { $arrayElemAt: ["$completedByUser.avatar", 0] }
							},
							null
						]
					},
					"followups.createdBy": {
						$cond: [
							{ $gt: [{ $size: "$createdByUser" }, 0] },
							{
								_id: { $arrayElemAt: ["$createdByUser._id", 0] },
								name: { $arrayElemAt: ["$createdByUser.name", 0] },
								avatar: { $arrayElemAt: ["$createdByUser.avatar", 0] }
							},
							null
						]
					}
				}
			},

			// FIXED: Re-group to get ALL followups back (not filtered)
			{
				$group: {
					_id: "$_id",
					ticketName: { $first: "$ticketName" },
					comments: { $first: "$comments" },
					dueDate: { $first: "$dueDate" },
					priority: { $first: "$priority" },
					documents: { $first: "$documents" },
					source: { $first: "$source" },
					status: { $first: "$status" },
					completedDate: { $first: "$completedDate" },
					createdAt: { $first: "$createdAt" },
					updatedAt: { $first: "$updatedAt" },
					// Push ALL followups back (not just the filtered ones)
					followups: {
						$push: {
							$cond: [
								{ $ne: ["$followups", null] },
								{
									_id: "$followups._id",
									title: "$followups.title",
									dueDate: "$followups.dueDate",
									isAssigned: "$followups.isAssigned",
									assignedTo: "$followups.assignedTo",
									createdBy: "$followups.createdBy",
									completionNote: "$followups.completionNote",
									details: "$followups.details",
									status: "$followups.status",
									completedBy: "$followups.completedBy",
									completedDate: "$followups.completedDate",
									createdAt: "$followups.createdAt",
									updatedAt: "$followups.updatedAt"
								},
								null
							]
						}
					}
				}
			},

			// Filter out null followups
			{
				$addFields: {
					followups: {
						$filter: {
							input: "$followups",
							as: "f",
							cond: { $ne: ["$$f", null] }
						}
					}
				}
			},

			// Add calculated fields - now showing ALL followups data
			{
				$addFields: {
					totalFollowups: { $size: "$followups" }, // Shows total count of ALL followups
					completedCount: {
						$size: {
							$filter: {
								input: "$followups",
								as: "f",
								cond: { $eq: ["$$f.status", "Completed"] }
							}
						}
					},
					inProgressOrCompletedCount: {
						$size: {
							$filter: {
								input: "$followups",
								as: "f",
								cond: {
									$or: [
										{ $eq: ["$$f.status", "In Progress"] },
										{ $eq: ["$$f.status", "Completed"] }
									]
								}
							}
						}
					},
					// FIXED: assignedList now shows ALL assigned users from ALL followups
					assignedList: {
						$setUnion: [
							[],
							{
								$map: {
									input: {
										$filter: {
											input: "$followups",
											as: "f",
											cond: {
												$ne: ["$$f.assignedTo", null]
											}
										}
									},
									as: "f",
									in: {
										_id: "$$f.assignedTo._id",
										name: "$$f.assignedTo.name",
										avatar: "$$f.assignedTo.avatar"
									}
								}
							}
						]
					}
				}
			},

			// Apply completed filter using ticket's own status field
			...(completed === "true"
				? [
						{
							$match: {
								status: "Completed"
							}
						}
					]
				: [
						{
							$match: {
								status: { $in: ["Not Started", "In Progress"] }
							}
						}
					]),

			// Final projection
			{
				$project: {
					title: "$ticketName",
					comment: { $size: { $ifNull: ["$comments", []] } },
					dueDate: 1,
					priority: 1,
					hasDocument: {
						$cond: [{ $gt: [{ $size: { $ifNull: ["$documents", []] } }, 0] }, true, false]
					},
					source: 1,
					status: 1,
					completedDate: 1,
					assignedList: 1, // Shows ALL assigned users
					progress: {
						total: "$totalFollowups", // Shows total count of ALL followups
						complete: "$completedCount"
					},
					createdAt: 1,
					updatedAt: 1
				}
			},

			{ $sort: sortStage },
			{ $skip: skip },
			{ $limit: parseInt(limit) }
		];

		const ticketsAgg = await Ticket.aggregate(pipeline);

		// FIXED: Build total count pipeline with correct logic
		let totalCountPipeline = [
			{ $match: matchStage } // Use the same match stage which includes assignee filter
		];

		// Apply the completed filter for total count
		totalCountPipeline = totalCountPipeline.concat([
			// Apply the same completed filter logic as in main pipeline
			...(completed === "true"
				? [
						{
							$match: {
								status: "Completed"
							}
						}
					]
				: [
						{
							$match: {
								status: { $in: ["Not Started", "In Progress"] }
							}
						}
					]),
			{ $count: "total" }
		]);

		const totalCountResult = await Ticket.aggregate(totalCountPipeline);
		const totalCount = totalCountResult.length > 0 ? totalCountResult[0].total : 0;

		sendResponse(res, {
			statusCode: StatusCodes.OK,
			success: true,
			message: "Tickets fetched successfully",
			data: ticketsAgg,
			meta: {
				currentPage: parseInt(page),
				totalPages: Math.ceil(totalCount / limit),
				totalCount,
				limit: parseInt(limit)
			}
		});
	} catch (error) {
		log.error("Error in getAllTickets:", error);
		sendResponse(res, {
			statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
			success: false,
			message: "Failed to fetch tickets",
			data: error.message
		});
	}
});

const getATicket = catchAsync(async (req, res) => {
	const id = req.params.id;

	if (!isValidObjectId(id)) {
		return sendResponse(res, {
			statusCode: StatusCodes.BAD_REQUEST,
			success: false,
			message: "Invalid ticket ID",
			data: null
		});
	}

	const result = await Ticket.findById(id)
		.populate({
			path: "viewedBy.user",
			select: "_id name email avatar"
		})
		.exec();

	if (!result) {
		return sendResponse(res, {
			statusCode: StatusCodes.NOT_FOUND,
			success: false,
			message: "No data found with this id",
			data: null
		});
	}

	sendResponse(res, {
		statusCode: StatusCodes.OK,
		success: true,
		message: "Ticket fetched successfully",
		data: result
	});
});

const updateATicket = catchAsync(async (req, res) => {
	const id = req.params.id;

	if (!isValidObjectId(id)) {
		return sendResponse(res, {
			statusCode: StatusCodes.BAD_REQUEST,
			success: false,
			message: "Invalid ticket ID",
			data: null
		});
	}

	try {
		const ticket = await Ticket.findById(id);
		if (!ticket) {
			return sendResponse(res, {
				statusCode: StatusCodes.NOT_FOUND,
				success: false,
				message: "Ticket not found",
				data: null
			});
		}

		// Fields that users cannot update manually (system-controlled)
		const systemControlledFields = ["status", "completedDate"];

		const updatedTicketData = {};
		const arrayUpdates = [];

		// Clean the request body - remove read-only fields and empty values
		const cleanedBody = { ...req.body };

		// Remove system-controlled fields
		systemControlledFields.forEach((field) => {
			if (cleanedBody[field] !== undefined) {
				log.warn(`Ignoring manual update attempt for system-controlled field: ${field}`);
				delete cleanedBody[field];
			}
		});

		// Remove metadata fields that shouldn't be updated
		const metadataFields = ["_id", "__v", "createdAt", "updatedAt", "source"];
		metadataFields.forEach((field) => {
			delete cleanedBody[field];
		});

		// Separate fields: top-level, nested, and arrays
		for (const [key, value] of Object.entries(cleanedBody)) {
			if (value === undefined || value === null) {
				// Handle null values explicitly
				if (value === null) {
					updatedTicketData[key] = null;
				}
				continue;
			}

			// Handle arrays with sub documents (like followups, documents)
			if (Array.isArray(value)) {
				// Check if it's an array of sub documents (has _id field)
				if (value.length > 0 && value[0] && typeof value[0] === "object" && value[0]._id) {
					arrayUpdates.push({ field: key, items: value });
				} else {
					// Handle arrays of ObjectIds (like assignedTo)
					updatedTicketData[key] = value.map((item) => {
						if (typeof item === "object" && item._id) {
							return item._id; // Extract just the ID
						}
						return item;
					});
				}
			}
			// Handle nested objects (like staffId, participantId)
			else if (typeof value === "object" && value !== null) {
				if (value._id) {
					// It's a populated reference, extract just the ID
					updatedTicketData[key] = value._id;
				} else {
					// It's a nested object with multiple properties
					Object.entries(value).forEach(([subKey, subVal]) => {
						if (subVal !== undefined) {
							updatedTicketData[`${key}.${subKey}`] = subVal;
						}
					});
				}
			}
			// Handle primitive values
			else {
				updatedTicketData[key] = value;
			}
		}

		// Special logic for linkTo resets
		if (cleanedBody.linkTo !== undefined) {
			if (cleanedBody.linkTo !== "Staff") {
				ticket.staffId = null;
				updatedTicketData.staffId = null;
			}
			if (cleanedBody.linkTo !== "Participant") {
				ticket.participantId = null;
				updatedTicketData.participantId = null;
			}
			if (cleanedBody.linkTo !== "Other") {
				ticket.othersName = "";
				updatedTicketData.othersName = "";
			}
		}

		// Apply top-level and nested updates
		Object.entries(updatedTicketData).forEach(([key, value]) => {
			ticket.set(key, value);
		});

		// Update array sub documents
		let followupsUpdated = false;
		for (const { field, items } of arrayUpdates) {
			if (field === "followups") {
				followupsUpdated = true;

				// Handle followups updates
				for (const item of items) {
					const subDoc = ticket.followups.id(item._id);
					if (!subDoc) {
						log.warn(`Followup with ID ${item._id} not found`);
						continue;
					}

					// Clean the followup item
					const cleanedItem = { ...item };
					delete cleanedItem._id;

					// Handle populated references in followups
					if (cleanedItem.assignedTo && typeof cleanedItem.assignedTo === "object") {
						cleanedItem.assignedTo = cleanedItem.assignedTo._id;
					}
					if (cleanedItem.createdBy && typeof cleanedItem.createdBy === "object") {
						cleanedItem.createdBy = cleanedItem.createdBy._id;
					}
					if (cleanedItem.completedBy && typeof cleanedItem.completedBy === "object") {
						cleanedItem.completedBy = cleanedItem.completedBy._id;
					}

					// Handle empty string dates
					if (cleanedItem.completedDate === "") {
						cleanedItem.completedDate = null;
					}
					if (cleanedItem.completionNote === "") {
						cleanedItem.completionNote = undefined;
					}

					// Track if followup status is being changed to 'Completed'
					const wasCompleted = subDoc.status === "Completed";
					const isNowCompleted = cleanedItem.status === "Completed";

					if (isNowCompleted && !wasCompleted) {
						// Set completion date and completed by if not already set
						if (!cleanedItem.completedDate) {
							cleanedItem.completedDate = new Date();
						}
						if (!cleanedItem.completedBy && req.user?.id) {
							cleanedItem.completedBy = req.user.id;
						}
					} else if (!isNowCompleted && cleanedItem.completedDate) {
						// If moving away from completed, clear completion data
						cleanedItem.completedDate = null;
						cleanedItem.completedBy = null;
						cleanedItem.completionNote = undefined;
					}

					// Apply updates to sub document
					Object.entries(cleanedItem).forEach(([k, v]) => {
						if (v !== undefined) {
							subDoc[k] = v;
						}
					});
				}
			} else if (field === "documents") {
				// Handle documents updates
				for (const item of items) {
					const subDoc = ticket.documents.id(item._id);
					if (!subDoc) {
						log.warn(`Document with ID ${item._id} not found`);
						continue;
					}

					const cleanedItem = { ...item };
					delete cleanedItem._id;

					// Handle populated references in documents
					if (cleanedItem.uploadedBy && typeof cleanedItem.uploadedBy === "object") {
						cleanedItem.uploadedBy = cleanedItem.uploadedBy._id;
					}

					Object.entries(cleanedItem).forEach(([k, v]) => {
						if (v !== undefined) {
							subDoc[k] = v;
						}
					});
				}
			} else {
				// Handle other array fields that might have sub documents
				if (ticket[field] && typeof ticket[field].id === "function") {
					for (const item of items) {
						const subDoc = ticket[field].id(item._id);
						if (!subDoc) continue;

						Object.entries(item).forEach(([k, v]) => {
							if (k !== "_id" && v !== undefined) {
								subDoc[k] = v;
							}
						});
					}
				}
			}
		}

		// Automatic status and completion date management based on followups
		const updateTicketStatusAndCompletion = () => {
			if (ticket.followups && ticket.followups.length > 0) {
				const followupStatuses = ticket.followups.map((followup) => followup.status);

				// Check if all followups are completed
				const allCompleted = followupStatuses.every((status) => status === "Completed");

				// Check if any followup is in progress or completed
				const anyInProgressOrCompleted = followupStatuses.some(
					(status) => status === "In Progress" || status === "Completed"
				);

				const currentStatus = ticket.status;

				if (allCompleted) {
					// All followups completed - set ticket to completed
					ticket.status = "Completed";

					// Set completion date to now if not already set or if this is a new completion
					if (currentStatus !== "Completed") {
						ticket.completedDate = new Date();
					}
				} else if (anyInProgressOrCompleted) {
					// Some followups in progress or completed - set ticket to in progress
					ticket.status = "In Progress";
					// Clear completion date if ticket was previously completed
					if (currentStatus === "Completed") {
						ticket.completedDate = null;
					}
				} else {
					// All followups are 'Not Started' - set ticket to not started
					ticket.status = "Not Started";
					ticket.completedDate = null;
				}
			}
			// If no followups exist, don't auto-change status
		};

		// Apply the status and completion logic only if followups were updated
		if (followupsUpdated || arrayUpdates.some((update) => update.field === "followups")) {
			updateTicketStatusAndCompletion();
		}

		// Validate before saving
		const validationError = ticket.validateSync();
		if (validationError) {
			const messages = Object.values(validationError.errors).map((e) => e.message);
			return sendResponse(res, {
				statusCode: StatusCodes.BAD_REQUEST,
				success: false,
				message: "Validation failed",
				data: { errors: messages }
			});
		}

		// Save with validation
		await ticket.save();

		// Re-populate references
		const populatedTicket = await Ticket.findById(ticket._id);

		return sendResponse(res, {
			statusCode: StatusCodes.OK,
			success: true,
			message: "Ticket updated successfully",
			data: populatedTicket
		});
	} catch (error) {
		log.error("Update ticket error:", error);

		// Standard error handling
		if (error.name === "ValidationError") {
			const messages = Object.values(error.errors).map((e) => e.message);
			return sendResponse(res, {
				statusCode: StatusCodes.BAD_REQUEST,
				success: false,
				message: "Validation failed",
				data: { errors: messages }
			});
		}

		if (error.name === "CastError") {
			return sendResponse(res, {
				statusCode: StatusCodes.BAD_REQUEST,
				success: false,
				message: `Invalid ${error.path}: ${error.value}`,
				data: null
			});
		}

		if (error.code === 11000) {
			const duplicateField = Object.keys(error.keyValue)[0];
			return sendResponse(res, {
				statusCode: StatusCodes.CONFLICT,
				success: false,
				message: `${duplicateField} already exists`,
				data: null
			});
		}

		return sendResponse(res, {
			statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
			success: false,
			message: "An error occurred while updating the ticket",
			data: {
				error: error.message,
				stack: process.env.NODE_ENV === "development" ? error.stack : undefined
			}
		});
	}
});

const deleteATicket = catchAsync(async (req, res) => {
	const id = req.params.id;

	if (!isValidObjectId(id)) {
		return sendResponse(res, {
			statusCode: StatusCodes.BAD_REQUEST, // 400
			success: false,
			message: "Invalid ticket ID",
			data: null
		});
	}

	const result = await Ticket.findByIdAndDelete(id);

	if (!result) {
		return sendResponse(res, {
			statusCode: StatusCodes.NOT_FOUND, // 404
			success: false,
			message: "Ticket not found",
			data: null
		});
	}

	sendResponse(res, {
		statusCode: StatusCodes.OK, // 200
		success: true,
		message: "Ticket deleted successfully",
		data: result
	});
});

const recordTicketView = async (req, res) => {
	try {
		const id = req.params.id;
		const userId = req.user._id;

		const ticket = await Ticket.findById(id);

		if (!ticket) {
			return res.status(404).json({ message: "Ticket not found" });
		}

		const alreadyViewed = ticket.viewedBy.some(
			(entry) => entry.user.toString() === userId.toString()
		);

		if (!alreadyViewed) {
			ticket.viewedBy.push({ user: userId });
			await ticket.save();
		}

		res.status(200).json({ message: "View recorded" });
	} catch (error) {
		log.error("Error recording ticket view:", error);
		res.status(500).json({ message: "Server error" });
	}
};

// add comment
const addComment = async (req, res) => {
	try {
		const { id } = req.params;

		if (!isValidObjectId(id)) {
			return sendResponse(res, {
				statusCode: StatusCodes.BAD_REQUEST,
				success: false,
				message: "Invalid ticket ID",
				data: null
			});
		}

		const { comment, mentions = [] } = req.body;
		const user = req.user;
		if (!comment || comment.trim().length === 0) {
			return sendResponse(res, {
				statusCode: StatusCodes.BAD_REQUEST,
				success: false,
				message: "Comment is required",
				data: null
			});
		}

		const ticket = await Ticket.findById(id);
		if (!ticket)
			return sendResponse(res, {
				statusCode: StatusCodes.NOT_FOUND,
				success: false,
				message: "Ticket not found",
				data: null
			});

		// Prepare new comment object with authenticated user info
		const newComment = {
			commentUser: user._id,
			comment: comment.trim(),
			mentions,
			replies: []
		};

		ticket.comments.push(newComment);
		await ticket.save();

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
		const { id, cid } = req.params;
		const { reply: replyComment } = req.body;
		const user = req.user;

		if (!replyComment || replyComment.trim() === "") {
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

		// Fetch ticket with necessary populates to access emails and names
		const ticket = await Ticket.findById(id).populate([
			{ path: "comments.commentUser", select: "name email" },
			{ path: "comments.mentions", select: "name email" }
		]);

		if (!ticket) {
			return sendResponse(res, {
				statusCode: StatusCodes.NOT_FOUND,
				success: false,
				message: "Ticket not found",
				data: null
			});
		}

		// Find the comments
		const comment = ticket.comments.find((c) => c._id.toString() === cid);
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
			replyUser: user._id,
			replyComment: replyComment.trim()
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
                ${replyComment.trim()}
              </blockquote>
              <p>On the following comment:</p>
              <blockquote style="background: #f1f1f1; padding: 15px; border-left: 4px solid #2196F3; margin: 10px 0;">
                ${comment.comment}
              </blockquote>
              <p>View the details <a href="${process.env.PORTAL_URL}/tickets/${id}" style="color: #4CAF50; text-decoration: none;">here</a>.</p>
            </div>
          `
				};
				return sendEmail(mailOptions);
			});
			Promise.all(mailPromises).catch((err) => log.error("Error sending emails:", err));
		}

		await ticket.save();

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
	createTicket,
	getAllTickets,
	getATicket,
	deleteATicket,
	updateATicket,
	recordTicketView,
	addComment,
	addReply
};
