const careViewBudget = require("@src/utils/careViewBudget");
const CSVTrack = require("../csv-track/csv-track.model");
const NonRegisteredParticipantProvidedService = require("../non-registered-participant-provided-service/non-registered-participant-provided-service.model");
const DetailedMember = require("./detailed-member.model");
const Staff = require("../staff/staff.model");
const catchAsync = require("@src/shared/catchAsync");
const { getDocumentType, deleteFromSpaces } = require("@src/utils/fileStorage");
const sendResponse = require("@src/shared/sendResponse");

const getAllMembersWithDetails = async (_req, res) => {
	try {
		const detailedMembers = await DetailedMember.find(
			{},
			{
				name: 1,
				ndis: 1,
				community: 1,
				serviceType: 1,
				actionTaken: 1,
				cohort: 1,
				engagement: 1,
				archived: 1,
				"details.clientInfo": 1,
				"details.status": 1,
				"details.planBudgets": 1,
				"details.ndisPlanStartDate": 1,
				"details.ndisPlanEndDate": 1,
				"details.avatar": 1
			}
		);

		if (!detailedMembers.length) {
			return res.status(204).json({ message: "No Members found" });
		}

		res.json(detailedMembers);
	} catch (error) {
		console.log(error);
		res.status(500).json({ message: "Error fetching members", error: error.message });
	}
};

const getMemberById = async (req, res) => {
	try {
		const { id } = req.params;

		const member = await DetailedMember.findById(id);

		if (!member) {
			return res.status(404).json({ message: "Member not found" });
		}

		res.json(member);
	} catch (error) {
		console.error(error);
		res.status(500).json({ message: "Error fetching member", error: error.message });
	}
};

const createNewMember = async (req, res) => {
	// Basic validation for required fields
	if (!req?.body?.name || !req?.body?.ndis || !req?.body?.serviceType) {
		return res.status(400).json({ message: "Name, NDIS, and serviceType fields are required." });
	}

	// Validate service type specific requirements
	switch (req.body.serviceType) {
		case "direct_support":
			if (!req.body.community) {
				return res.status(400).json({
					message: "Community is required for direct support service type"
				});
			}
			break;
		case "both":
			if (!req.body.community || !req.body.coordinatorName) {
				return res.status(400).json({
					message: "Both community and coordinator name are required for 'both' service type"
				});
			}
			break;
		case "support_coordination":
			if (!req.body.coordinatorName) {
				return res.status(400).json({
					message: "Coordinator name is required for support coordination service type"
				});
			}
			break;
		default:
			return res.status(400).json({
				message: "Invalid service type. Must be 'direct_support', 'both', or 'support_coordination'"
			});
	}

	let memberInfo = null;
	try {
		memberInfo = await careViewBudget(req.body.ndis);
	} catch (error) {
		console.error("Error retrieving member information:", error);
	}

	// Check if the member already exists
	const existingMember = await DetailedMember.findOne({ ndis: req.body.ndis });
	if (existingMember) {
		return res.status(409).json({ message: "Member already exists" });
	}

	// Create the new member with conditional fields
	try {
		const memberData = {
			name: req.body.name,
			ndis: req.body.ndis,
			serviceType: req.body.serviceType,
			budget: req.body.budget || 0,
			details: memberInfo || null
		};

		// Add conditional fields based on service type
		if (["direct_support", "both"].includes(req.body.serviceType)) {
			memberData.community = req.body.community;
		}
		if (["support_coordination", "both"].includes(req.body.serviceType)) {
			memberData.coordinatorName = req.body.coordinatorName;
		}

		const result = await DetailedMember.create(memberData);
		res.status(201).json(result);
		console.log(result);
	} catch (error) {
		console.error("Error creating member:", error);
		res.status(500).json({ message: "Failed to create member." });
	}
};

const updateMember = async (req, res) => {
	// Check if ID is provided
	if (!req?.body?.id) return res.status(400).json({ message: "ID parameter required" });

	try {
		// Find member by ID
		const member = await DetailedMember.findOne({ _id: req.body.id }).exec();

		// Handle if member not found
		if (!member) {
			return res.status(204).json({ message: `No member matches ID ${req.body.id}` });
		}

		// Update member fields based on request body
		if (req.body?.name) {
			member.name = req.body.name;
		}

		if (req.body?.ndis) {
			member.ndis = req.body.ndis;
		}

		if (req.body?.community) {
			member.community = req.body.community; // Fix assignment to correct field
		}

		// Update isOver and isUnder based on mutually exclusive logic
		if (req.body?.isOver !== undefined) {
			member.isOver = Boolean(req.body.isOver);
			if (member.isOver) {
				member.isUnder = false; // Ensure mutual exclusivity
			}
		}

		if (req.body?.isUnder !== undefined) {
			member.isUnder = Boolean(req.body.isUnder);
			if (member.isUnder) {
				member.isOver = false; // Ensure mutual exclusivity
			}
		}

		// update if user dob is provided
		if (req.body?.dob) {
			member.details.dob = req.body.dob;
		}

		// update if user phone is provided
		if (req.body?.phone) {
			member.details.contractNumber = req.body.phone;
		}

		// update if user suburb is provided
		if (req.body?.suburb) {
			member.details.clientInfo.suburb = req.body.suburb;
		}

		// update if user archived is provided
		if (typeof req.body.archived !== "undefined") {
			member.archived = req.body.archived === "true" || req.body.archived === true;
		}

		// If userName and actionDetails are provided, set actionTaken to true and add to actionsArray
		if (req.body?.userName && req.body?.actionDetails) {
			member.actionTaken = true;
			const newAction = {
				userName: req.body.userName,
				time: new Date(), // Use current date and time
				actionDetails: req.body.actionDetails
			};
			member.actionsArray.push(newAction); // Add the new action to actionsArray
		}

		// Save the updated member
		const result = await member.save();
		res.json(result);
		console.log(result);
	} catch (error) {
		// Error handling for any issues during the database operation
		console.error(error);
		res.status(500).json({ message: "An error occurred while updating the member." });
	}
};

const deleteMember = async (req, res) => {
	if (!req?.body?.id) return res.status(400).json({ message: "ID parameter required" });

	const member = await DetailedMember.findOne({ _id: req.body.id }).exec();
	if (!member) {
		return res.status(204).json({ message: `${req.body.id} not found` });
	}

	const result = await member.deleteOne({ _id: req.body.id });
	console.log(result);
	res.json(result);
};

const uploadTrackData = async (req, res) => {
	try {
		const { trackData } = req.body;

		// Save trackData in CSVTrack
		if (trackData) {
			await CSVTrack.create(trackData);
		}

		res.status(200).json({ message: "Track data uploaded successfully" });
	} catch (error) {
		console.error("Error uploading track data:", error);
		res.status(500).json({ error: "Internal server error" });
	}
};

const uploadServiceDataChunk = async (req, res) => {
	try {
		const { serviceDataChunk, chunkIndex, totalChunks } = req.body;
		const { clientNo, data, totalAmountSum, clientName, groupType } = serviceDataChunk;

		if (groupType === "regularService") {
			// Keep the original logic for regularService
			const member = await DetailedMember.findOne({ ndis: clientNo });

			if (member) {
				// Push the service data into providedServices array
				member.providedServices.push(...data);
				member.totalExpenditure += totalAmountSum;

				// Save the updated member document
				await member.save();
			} else {
				// Check if the clientNo exists in NonRegisteredParticipantProvidedService
				const nonRegisteredMember = await NonRegisteredParticipantProvidedService.findOne({
					ndis: clientNo
				});

				if (nonRegisteredMember) {
					// Push the service data into providedServices array
					nonRegisteredMember.providedServices.push(...data);
					nonRegisteredMember.totalExpense += totalAmountSum;
					await nonRegisteredMember.save();
				} else {
					// Create a new NonRegisteredParticipantProvidedService entry
					await NonRegisteredParticipantProvidedService.create({
						ndis: clientNo,
						providedServices: data,
						totalExpense: totalAmountSum
					});
				}
			}
		} else if (groupType === "kilometers") {
			// For kilometers, search by name instead of ndis
			const member = await DetailedMember.findOne({ name: clientName });

			if (member) {
				// Initialize kilometerTraveledService array if it doesn't exist
				if (!member.kilometerTraveledService) {
					member.kilometerTraveledService = [];
				}

				// Push the service data into kilometerTraveledService array
				member.kilometerTraveledService.push(...data);
				member.totalExpenditure += totalAmountSum;

				// Save the updated member document
				await member.save();
			} else {
				// Check if the client exists in NonRegisteredParticipantProvidedService by name
				const nonRegisteredMember = await NonRegisteredParticipantProvidedService.findOne({
					name: clientName
				});

				if (nonRegisteredMember) {
					// Initialize kilometerTraveledService array if it doesn't exist
					if (!nonRegisteredMember.kilometerTraveledService) {
						nonRegisteredMember.kilometerTraveledService = [];
					}

					// Push the service data into kilometerTraveledService array
					nonRegisteredMember.kilometerTraveledService.push(...data);
					nonRegisteredMember.totalExpense += totalAmountSum;
					await nonRegisteredMember.save();
				} else {
					// Create a new NonRegisteredParticipantProvidedService entry
					await NonRegisteredParticipantProvidedService.create({
						name: clientName,
						kilometerTraveledService: data,
						totalExpense: totalAmountSum
					});
				}
			}
		} else {
			// For other types (provider traveled service), search by ndis as usual
			const member = await DetailedMember.findOne({ ndis: clientNo });

			if (member) {
				// Initialize providerTraveledService array if it doesn't exist
				if (!member.providerTraveledService) {
					member.providerTraveledService = [];
				}

				// Push the service data into providerTraveledService array
				member.providerTraveledService.push(...data);
				member.totalExpenditure += totalAmountSum;

				// Save the updated member document
				await member.save();
			} else {
				// Check if the clientNo exists in NonRegisteredParticipantProvidedService
				const nonRegisteredMember = await NonRegisteredParticipantProvidedService.findOne({
					ndis: clientNo
				});

				if (nonRegisteredMember) {
					// Initialize providerTraveledService array if it doesn't exist
					if (!nonRegisteredMember.providerTraveledService) {
						nonRegisteredMember.providerTraveledService = [];
					}

					// Push the service data into providerTraveledService array
					nonRegisteredMember.providerTraveledService.push(...data);
					nonRegisteredMember.totalExpense += totalAmountSum;
					await nonRegisteredMember.save();
				} else {
					// Create a new NonRegisteredParticipantProvidedService entry
					await NonRegisteredParticipantProvidedService.create({
						ndis: clientNo,
						providerTraveledService: data,
						totalExpense: totalAmountSum
					});
				}
			}
		}

		res.status(200).json({
			message: `Service data chunk ${chunkIndex + 1} of ${totalChunks} uploaded successfully`
		});
	} catch (error) {
		console.error("Error uploading service data chunk:", error);
		res.status(500).json({ error: "Internal server error" });
	}
};

const postUserData = async (req, res) => {
	try {
		const incidentReportData = req.body;
		console.log("Received incident report data:", incidentReportData);

		// Check if participant ID exists
		if (!incidentReportData.participant) {
			return res.status(400).json({ message: "Participant ID is required" });
		}

		// Verify the participant exists in the database
		const participant = await DetailedMember.findById(incidentReportData.participant).select("_id");

		if (!participant) {
			return res.status(404).json({ message: "Participant not found" });
		}

		// Add the incident report to the participant's records
		const updatedParticipant = await DetailedMember.findByIdAndUpdate(
			incidentReportData.participant,
			{ $push: { participantIncidentReports: incidentReportData } },
			{ new: true }
		).select("participantIncidentReports");

		res.status(201).json({
			message: "Incident report saved successfully",
			data: updatedParticipant
		});
	} catch (error) {
		console.error("Error saving incident report:", error);
		res.status(500).json({
			message: "Failed to save incident report",
			error: error.message
		});
	}
};

const addSchedule = async (req, res) => {
	try {
		const { meeting } = req.body;
		// console.log("Received meeting data:", meeting);
		// res.status(200).json({ message: "Meeting data received" });

		if (!meeting || !meeting.start || !meeting.end) {
			return res.status(400).json({ error: "Invalid meeting data" });
		}

		const member = await DetailedMember.findById(req.params.id);
		if (!member) {
			return res.status(404).json({ error: "Member not found" });
		}

		const staff = await Staff.findById(meeting.staffId);

		if (!staff) {
			return res.status(404).json({ error: "Staff not found" });
		}

		// Check for conflicts
		const start = new Date(meeting.start);
		const end = new Date(meeting.end);

		const conflict = member.meetingSchedules.some((schedule) => {
			const scheduleStart = new Date(schedule.start);
			const scheduleEnd = new Date(schedule.end);

			return (
				(start >= scheduleStart && start < scheduleEnd) || // Start time falls within existing meeting
				(end > scheduleStart && end <= scheduleEnd) || // End time falls within existing meeting
				(start <= scheduleStart && end >= scheduleEnd) // New meeting completely overlaps existing meeting
			);
		});

		if (conflict) {
			return res.status(400).json({ error: "Time slot unavailable" });
		}

		// Add the new meeting schedule
		member.meetingSchedules.push(meeting);
		await member.save();

		// Add the meeting to the staff's schedule
		staff.meetingSchedules.push(meeting);
		await staff.save();

		res.status(201).json(member);
	} catch (_err) {
		res.status(500).json({ error: "Server error" });
	}
};

const uploadAvatar = async (req, res) => {
	try {
		const { id } = req.params;

		// Check if the member exists
		const member = await DetailedMember.findOne({ _id: id }).exec();

		// Handle if member not found
		if (!member) {
			return res.status(204).json({ message: `No member matches ID ${req.body.id}` });
		}

		// Check if the file is uploaded
		if (!req.uploadedFile) {
			return res.status(400).json({ message: "No file uploaded" });
		}

		// Update the member's avatar field with the uploaded file URL
		member.details.avatar = req.uploadedFile;

		// Save the updated member document
		const updatedMember = await member.save();

		if (!updatedMember) {
			return res.status(500).json({ message: "Failed to update member" });
		}

		// Respond with success message and updated avatar URL
		res.status(200).json({
			message: "Avatar uploaded successfully",
			avatar: updatedMember.details.avatar
		});
	} catch (error) {
		console.error("Error uploading avatar:", error);
		res.status(500).json({ message: "Internal server error", error: error.message });
	}
};

const uploadDocuments = catchAsync(async (req, res, _next) => {
	// Get id from params
	const { id } = req.params;

	// Validate required fields
	if (!req.uploadedFile) {
		return res.status(400).json({
			success: false,
			message: "No file uploaded"
		});
	}

	if (!req.body.documentName || req.body.documentName.trim() === "") {
		return res.status(400).json({
			success: false,
			message: "Document name is required"
		});
	}

	// Retrieve user
	const member = await DetailedMember.findById(id);
	if (!member) {
		return res.status(404).json({
			success: false,
			message: "Member not found"
		});
	}

	// Get current year
	const currentYear = new Date().getFullYear().toString();

	// Create document object
	const planDocument = {
		documentName: req.body.documentName.trim(),
		description: req.body.description?.trim() || "",
		documentUrl: req.uploadedFile,
		documentType: getDocumentType(req.uploadedFile),
		hasExpiry: req.body.hasExpiry === "true" || req.body.hasExpiry === true,
		uploadedBy: req.body.userId || req.user?._id,
		source: req.body.source,
		size: req.file.size
	};

	// Handle expiry date
	if (planDocument.hasExpiry) {
		if (!req.body.expiryDate) {
			return res.status(400).json({
				success: false,
				message: "Expiry date is required when document has expiry"
			});
		}

		const expiryDate = new Date(req.body.expiryDate);
		if (Number.isNaN(expiryDate.getTime()) || expiryDate <= new Date()) {
			return res.status(400).json({
				success: false,
				message: "Valid future expiry date is required"
			});
		}

		planDocument.expiryDate = expiryDate;
	}

	// Find or create current year plan
	let currentYearPlanIndex = member.documentHub.findIndex(
		(yearPlan) => yearPlan.planYear === currentYear
	);

	if (currentYearPlanIndex !== -1) {
		// Add document to existing year plan
		member.documentHub[currentYearPlanIndex].documents.push(planDocument);
	} else {
		// Create new year plan
		const newYearPlan = {
			planYear: currentYear,
			expiryDate: new Date(parseInt(currentYear) + 1, 11, 31), // Dec 31st of next year
			planStatus: "ACTIVE",
			documents: [planDocument]
		};

		member.documentHub.push(newYearPlan);
		currentYearPlanIndex = member.documentHub.length - 1;
	}

	// Save the updated member
	try {
		await member.save();
	} catch (_error) {
		deleteFromSpaces(req.uploadedFile);
		return res.status(400).json({
			success: false,
			message: "Failed to save document information"
		});
	}

	// populate uploaded user
	await member.populate({
		path: `documentHub.${currentYearPlanIndex}.documents.${
			member.documentHub[currentYearPlanIndex].documents.length - 1
		}.uploadedBy`,
		select: "name avatar"
	});

	// Get the newly added document
	const addedDocument =
		member.documentHub[currentYearPlanIndex].documents[
			member.documentHub[currentYearPlanIndex].documents.length - 1
		];

	// Send response
	sendResponse(res, {
		statusCode: 201,
		success: true,
		message: "Document uploaded successfully",
		data: addedDocument
	});
});

// Retrieve all documents for a specific plan year
const planYearDocuments = catchAsync(async (req, res, _next) => {
	const { id, planYearId } = req.params;

	// Retrieve member
	const member = await DetailedMember.findById(id).populate({
		path: "documentHub.documents.uploadedBy",
		select: "name avatar"
	});
	if (!member) {
		return res.status(404).json({
			success: false,
			message: "Member not found"
		});
	}

	// Find the specific year plan
	const yearPlan = member.documentHub.find((plan) => plan._id.toString() === planYearId);

	if (!yearPlan) {
		return res.status(404).json({
			success: false,
			message: "No documents found for plan year"
		});
	}

	// Send response
	sendResponse(res, {
		statusCode: 200,
		success: true,
		message: "Plan year documents retrieved successfully",
		data: {
			planYear: yearPlan.planYear,
			planStatus: yearPlan.planStatus,
			expiryDate: yearPlan.expiryDate,
			documents: yearPlan.documents
		}
	});
});

// Update a specific document
const updateDocuments = catchAsync(async (req, res, _next) => {
	const { id, documentId, planYearId } = req.params;

	// Retrieve member
	const member = await DetailedMember.findById(id);
	if (!member) {
		return res.status(404).json({
			success: false,
			message: "Member not found"
		});
	}

	// Find the specific year plan
	const yearPlan = member.documentHub.find((plan) => plan._id.toString() === planYearId);

	if (!yearPlan) {
		return res.status(404).json({
			success: false,
			message: "Plan year not found"
		});
	}

	// Find the specific document
	const documentIndex = yearPlan.documents.findIndex((doc) => doc._id.toString() === documentId);

	if (documentIndex === -1) {
		return res.status(404).json({
			success: false,
			message: "Document not found"
		});
	}

	// Get document info before update
	const documentToUpdate = yearPlan.documents[documentIndex];

	// Extract file key
	const oldFileKey = documentToUpdate.documentUrl;

	// Update document fields if provided
	const updateFields = {};

	if (req.body.documentName) {
		updateFields.documentName = req.body.documentName.trim();
	}

	if (req.body.description !== undefined) {
		updateFields.description = req.body.description.trim();
	}

	if (req.body.source) {
		updateFields.source = req.body.source;
	}

	if (req.body.hasExpiry !== undefined) {
		updateFields.hasExpiry = req.body.hasExpiry === "true" || req.body.hasExpiry === true;

		// Handle expiry date
		if (updateFields.hasExpiry) {
			if (!req.body.expiryDate) {
				return res.status(404).json({
					success: false,
					message: "Document not found"
				});
			}

			const expiryDate = new Date(req.body.expiryDate);
			if (Number.isNaN(expiryDate.getTime()) || expiryDate <= new Date()) {
				return res.status(400).json({
					success: false,
					message: "Valid future expiry date is required"
				});
			}

			updateFields.expiryDate = expiryDate;
		} else {
			updateFields.expiryDate = undefined;
		}
	}

	// check file send or not and also check the url has or not.
	const URL = req.uploadedFile;
	if (req.file && URL) {
		updateFields.size = req.file.size;
		await deleteFromSpaces(oldFileKey);
	}

	// set new url
	updateFields.documentUrl = URL;

	// Apply updates
	Object.keys(updateFields).forEach((key) => {
		yearPlan.documents[documentIndex][key] = updateFields[key];
	});

	// Save the updated member
	try {
		await member.save();
	} catch (error) {
		console.error("Failed to update document:", error);
		return res.status(500).json({
			success: false,
			message: "Failed to update document"
		});
	}

	// Populate the uploadedBy field for the updated document
	await member.populate({
		path: `documentHub.${member.documentHub.findIndex(
			(plan) => plan._id.toString() === planYearId
		)}.documents.${documentIndex}.uploadedBy`,
		select: "name avatar"
	});

	// Send response
	sendResponse(res, {
		statusCode: 200,
		success: true,
		message: "Document updated successfully",
		data: {
			updatedDocument: yearPlan.documents[documentIndex]
		}
	});
});

// delete specific document
const deleteDocuments = catchAsync(async (req, res, _next) => {
	const { id, documentId, planYearId } = req.params;

	// Retrieve member
	const member = await DetailedMember.findById(id);
	if (!member) {
		return res.status(404).json({
			success: false,
			message: "Member not found"
		});
	}

	// Find the specific year plan
	const yearPlan = member.documentHub.find((plan) => plan._id.toString() === planYearId);

	if (!yearPlan) {
		return res.status(404).json({
			success: false,
			message: "Plan year not found"
		});
	}

	// Find the specific document
	const documentIndex = yearPlan.documents.findIndex((doc) => doc._id.toString() === documentId);

	if (documentIndex === -1) {
		return res.status(404).json({
			success: false,
			message: "Document not found"
		});
	}

	// Get document info before deletion
	const documentToDelete = yearPlan.documents[documentIndex];

	// Extract file key
	const fileKey = documentToDelete.documentUrl;

	// Step 1: Delete from storage first
	try {
		if (fileKey) {
			await deleteFromSpaces(fileKey);
		}
	} catch (storageError) {
		console.error("Failed to delete file from storage:", storageError);
		return res.status(500).json({
			success: false,
			message: "Failed to delete file from storage"
		});
	}

	// Step 2: Delete from database
	try {
		yearPlan.documents.splice(documentIndex, 1);
		await member.save();
	} catch (dbError) {
		console.error("Failed to delete document from database:", dbError);

		return res.status(500).json({
			success: false,
			message: "Failed to delete document from database"
		});
	}

	// Send response
	sendResponse(res, {
		statusCode: 200,
		success: true,
		message: "Document deleted successfully",
		data: {
			deletedDocument: {
				documentId: documentToDelete._id,
				documentName: documentToDelete.documentName,
				planYear: yearPlan.planYear
			},
			remainingDocuments: yearPlan.documents.length
		}
	});
});

module.exports = {
	getAllMembersWithDetails,
	createNewMember,
	updateMember,
	deleteMember,
	uploadTrackData,
	uploadServiceDataChunk,
	getMemberById,
	postUserData,
	addSchedule,
	uploadAvatar,
	uploadDocuments,
	planYearDocuments,
	updateDocuments,
	deleteDocuments
};
