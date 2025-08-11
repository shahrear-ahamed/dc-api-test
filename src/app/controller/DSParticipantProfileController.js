const ParticipantProfile = require("../model/ParticipantProfile");
const catchAsync = require("../../shared/catchAsync");
const sendResponse = require("../../shared/sendResponse");
const {
	mergeParticipantData,
	createOrUpdatePlanYearData
} = require("../../utils/DSParticipantProfile.utils");
const { deleteFromSpaces, getDocumentType, generatePlanYear } = require("../../utils/fileStorage");
const mongoose = require("mongoose");

const createProfile = catchAsync(async (_req, res) => {
	const profile = await ParticipantProfile.create({});

	sendResponse(res, {
		statusCode: 201,
		success: true,
		message: "Profile created successfully",
		data: { participantId: profile._id }
	});
});

const uploadProfileImage = catchAsync(async (req, res) => {
	const { id } = req.params;

	const participant = await ParticipantProfile.findOne({ _id: id }).exec();

	if (!participant) {
		return res.status(404).json({ message: `No member matches ID ${id}` });
	}

	if (!req.uploadedFile) {
		return res.status(400).json({ message: "No file uploaded" });
	}

	participant.participantInformation = participant.participantInformation || {};
	participant.participantInformation.avatar = req.uploadedFile;

	const updatedMember = await participant.save();

	if (!updatedMember) {
		return res.status(500).json({ message: "Failed to update member" });
	}

	sendResponse(res, {
		statusCode: 200,
		success: true,
		message: "Profile image uploaded successfully",
		data: { url: updatedMember.participantInformation.avatar }
	});
});

const uploadDocument = catchAsync(async (req, res) => {
	const { id } = req.params;
	const { documentName, description, source, hasExpiry, expiryDate } = req.body;

	if (!req.uploadedFile) {
		return res.status(400).json({
			success: false,
			message: "No file uploaded"
		});
	}

	if (!documentName?.trim()) {
		return res.status(400).json({
			success: false,
			message: "Document name is required"
		});
	}

	const participant = await ParticipantProfile.findById(id);
	if (!participant) {
		return res.status(404).json({
			success: false,
			message: "Participant not found"
		});
	}

	const document = {
		documentName: documentName.trim(),
		description: description?.trim() || "",
		documentUrl: req.uploadedFile,
		documentType: getDocumentType(req.uploadedFile),
		source: source || "Other",
		size: req.file.size,
		hasExpiry: hasExpiry === "true" || hasExpiry === true,
		uploadedBy: req.user?._id
	};

	if (!document.uploadedBy) {
		return res.status(400).json({
			success: false,
			message: "uploadedBy is required"
		});
	}

	if (document.hasExpiry) {
		if (!expiryDate) {
			return res.status(400).json({
				success: false,
				message: "Expiry date is required when document has expiry"
			});
		}

		const parsedExpiryDate = new Date(expiryDate);
		if (Number.isNaN(parsedExpiryDate.getTime()) || parsedExpiryDate <= new Date()) {
			return res.status(400).json({
				success: false,
				message: "Valid future expiry date is required"
			});
		}

		document.expiryDate = parsedExpiryDate;
	}

	try {
		let addedDocument;
		let responseData;

		if (participant.draft) {
			await participant.documents.push(document);
			await participant.save();

			addedDocument = participant.documents[participant.documents.length - 1];
			responseData = {
				documentName: addedDocument.documentName,
				size: addedDocument.size,
				documentType: addedDocument.documentType,
				storedIn: "temporary",
				planYear: null
			};
		} else {
			const targetHub = participant.getCurrentDocumentHub();

			if (!targetHub) {
				return res.status(400).json({
					success: false,
					message:
						"No active document hub found for this participant. Please ensure the participant has an active plan."
				});
			}

			targetHub.documents.push(document);
			await participant.save();

			addedDocument = targetHub.documents[targetHub.documents.length - 1];
			responseData = {
				documentName: addedDocument.documentName,
				size: addedDocument.size,
				documentType: addedDocument.documentType,
				storedIn: "documentHub",
				planYear: targetHub.planYear,
				hubStatus: targetHub.planStatus
			};
		}

		sendResponse(res, {
			statusCode: 201,
			success: true,
			message: "Document uploaded successfully",
			data: responseData
		});
	} catch (error) {
		deleteFromSpaces(req.uploadedFile);
		return res.status(400).json({
			success: false,
			message: error.message || "Failed to save document information"
		});
	}
});

const updateProfile = catchAsync(async (req, res) => {
	const { id } = req.params;
	const updateData = req.body;

	const currentParticipant = await ParticipantProfile.findById(id);
	if (!currentParticipant) {
		return sendResponse(res, {
			statusCode: 404,
			success: false,
			message: "Profile not found"
		});
	}

	const isFirstTimeComplete = currentParticipant.draft === true && updateData.draft === false;

	try {
		if (isFirstTimeComplete) {
			const planStart =
				updateData.planDetails?.planStart || currentParticipant.planDetails?.planStart;
			const planEnd = updateData.planDetails?.planEnd || currentParticipant.planDetails?.planEnd;

			if (!planStart || !planEnd) {
				return sendResponse(res, {
					statusCode: 400,
					success: false,
					message:
						"Plan start and end dates are required when completing profile for the first time"
				});
			}

			const planYear = generatePlanYear(planStart, planEnd);

			if (!planYear) {
				return sendResponse(res, {
					statusCode: 400,
					success: false,
					message: "Unable to generate plan year from provided dates"
				});
			}

			// Check if plan year already exists
			const existingPlanYear = currentParticipant.hasExistingPlanYear(planYear);
			const documentsToMove = currentParticipant.documents?.length || 0;

			// Deep merge participant data
			const mergedData = mergeParticipantData(currentParticipant, updateData);

			// Apply the merged data to the participant
			Object.assign(currentParticipant, mergedData);

			// Create or update DocumentHub, Goals, and CarePlans
			await createOrUpdatePlanYearData(currentParticipant, planYear, existingPlanYear);

			// Handle document movement if there are documents to move
			if (documentsToMove > 0) {
				try {
					const targetHub = currentParticipant.documentHub.find((hub) => hub.planYear === planYear);

					if (targetHub && currentParticipant.documents?.length > 0) {
						if (!targetHub.documents) {
							targetHub.documents = [];
						}
						targetHub.documents.push(...currentParticipant.documents);
						currentParticipant.documents = [];
					}
				} catch (moveError) {
					console.error("Error moving documents:", moveError?.message);
					return sendResponse(res, {
						statusCode: 400,
						success: false,
						message: `Failed to move documents to hub: ${moveError?.message}`
					});
				}
			}

			const updatedProfile = await currentParticipant.save();

			return sendResponse(res, {
				statusCode: 200,
				success: true,
				message: existingPlanYear
					? "Profile completed successfully. Plan year data updated."
					: "Profile completed successfully. New plan year data created.",
				data: {
					profile: updatedProfile,
					documentsMovedToHub: documentsToMove,
					planYear: planYear,
					usedExistingPlanYear: existingPlanYear
				}
			});
		} else {
			// Regular update - use deep merge to preserve existing data
			const mergedData = mergeParticipantData(currentParticipant, updateData);

			const updatedProfile = await ParticipantProfile.findByIdAndUpdate(id, mergedData, {
				new: true,
				runValidators: false,
				context: "query"
			});

			return sendResponse(res, {
				statusCode: 200,
				success: true,
				message: "Profile updated successfully",
				data: updatedProfile
			});
		}
	} catch (error) {
		console.error("Error in updateProfile:", error.message);

		return sendResponse(res, {
			statusCode: 400,
			success: false,
			message: error.message || "Failed to update profile"
		});
	}
});

const getAllProfiles = catchAsync(async (req, res) => {
	const { draft } = req.query;
	const filter = { draft: draft === "true" };

	const profiles = await ParticipantProfile.find(filter);

	sendResponse(res, {
		statusCode: 200,
		success: true,
		message: "Profiles retrieved successfully",
		data: profiles
	});
});

const getProfileById = catchAsync(async (req, res) => {
	const { id } = req.params;

	const participant = await ParticipantProfile.aggregate([
		{
			$match: { _id: new mongoose.Types.ObjectId(id) }
		},
		{
			$lookup: {
				from: "profiles",
				localField: "careTeamMembers.profile",
				foreignField: "_id",
				as: "careTeamProfiles"
			}
		},
		{
			$addFields: {
				careTeamMembers: {
					$map: {
						input: "$careTeamProfiles",
						as: "member",
						in: {
							_id: "$$member._id",
							name: {
								$trim: {
									input: {
										$concat: [
											{ $ifNull: ["$$member.firstName", ""] },
											" ",
											{ $ifNull: ["$$member.lastName", ""] },
											" ",
											{ $ifNull: ["$$member.preferredName", ""] }
										]
									}
								}
							},
							email: { $ifNull: ["$$member.email", ""] },
							phone: { $ifNull: ["$$member.phone", ""] },
							professionalRole: { $ifNull: ["$$member.professionalRole", ""] },
							supportType: { $ifNull: ["$$member.supportType", ""] },
							organisation: { $ifNull: ["$$member.organisation", ""] },
							relation: {
								$let: {
									vars: {
										rel: {
											$first: {
												$filter: {
													input: "$$member.relations",
													as: "rel",
													cond: {
														$eq: ["$$rel.participant", "$$ROOT._id"]
													}
												}
											}
										}
									},
									in: {
										$ifNull: ["$$rel.relation", ""]
									}
								}
							},
							type: {
								$let: {
									vars: {
										rel: {
											$first: {
												$filter: {
													input: "$$member.relations",
													as: "rel",
													cond: {
														$eq: ["$$rel.participant", "$$ROOT._id"]
													}
												}
											}
										}
									},
									in: {
										$ifNull: ["$$rel.type", []]
									}
								}
							}
						}
					}
				}
			}
		},
		{
			$project: {
				participantInformation: 1,
				disabilityMedicalCondition: 1,
				planDetails: 1,
				ROC: 1,
				careTeam: 1,
				participantIncidentReports: 1,
				documentHub: 1,
				documents: 1,
				weeklyEngagement: 1,
				draft: 1,
				archived: 1,
				carePlan: 1,
				goals: 1,
				cohort: 1,
				careTeamMembers: 1,
				createdAt: 1,
				updatedAt: 1
			}
		}
	]);

	if (!participant?.[0]) {
		return sendResponse(res, {
			statusCode: 404,
			success: false,
			message: "Participant not found"
		});
	}

	// Populate emergencyContactId (if needed)
	const populated = await ParticipantProfile.populate(participant[0], {
		path: "participantInformation.emergencyContactId"
	});

	return sendResponse(res, {
		statusCode: 200,
		success: true,
		message: "Profile retrieved successfully",
		data: populated
	});
});

const deleteProfile = catchAsync(async (req, res) => {
	const { id } = req.params;

	const profile = await ParticipantProfile.findById(id);
	if (!profile) {
		return sendResponse(res, {
			statusCode: 404,
			success: false,
			message: "Profile not found"
		});
	}

	// Delete associated files from storage
	const filesToDelete = [];
	if (profile.avatar?.key) filesToDelete.push(profile.avatar.key);
	if (profile.document?.key) filesToDelete.push(profile.document.key);

	// Delete files from storage
	for (const fileKey of filesToDelete) {
		try {
			await deleteFromSpaces(fileKey);
		} catch (error) {
			console.error(`Failed to delete file ${fileKey}:`, error);
		}
	}

	// Delete profile from database
	await ParticipantProfile.findByIdAndDelete(id);

	sendResponse(res, {
		statusCode: 200,
		success: true,
		message: "Profile deleted successfully"
	});
});

// Retrieve all documents for a specific plan year
const planYearDocuments = catchAsync(async (req, res) => {
	const { id, planYearId } = req.params;

	// Retrieve member
	const member = await ParticipantProfile.findById(id).populate({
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

// mock delete a document
const archivedDocument = catchAsync(async (req, res) => {
	const { id, documentId, planYearId } = req.params;

	// Retrieve member
	const member = await ParticipantProfile.findById(id);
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

	// Update document fields if provided
	const updateFields = {};

	if (typeof req.body.archived === "boolean") {
		updateFields.archived = req.body.archived;
	}

	// Apply updates
	Object.keys(updateFields).forEach((key) => {
		yearPlan.documents[documentIndex][key] = updateFields[key];
	});

	// Save the updated member
	try {
		await member.save();
	} catch (error) {
		return res.status(500).json({
			success: false,
			message: error.message || "Failed to update document"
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
		// data: yearPlan.documents[documentIndex],
		data: { body: req.body, yearPlan, documentIndex, documentToUpdate }
	});
});

// Update a specific document
const updateDocuments = catchAsync(async (req, res) => {
	const { id, documentId, planYearId } = req.params;

	// Retrieve member
	const member = await ParticipantProfile.findById(id);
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

	// Update document fields if provided
	const updateFields = {};

	if (req.body.documentName) {
		updateFields.documentName = req.body.documentName.trim();
	}

	// Apply updates
	Object.keys(updateFields).forEach((key) => {
		yearPlan.documents[documentIndex][key] = updateFields[key];
	});

	// Save the updated member
	try {
		await member.save();
	} catch (error) {
		return res.status(500).json({
			success: false,
			message: error.message || "Failed to update document"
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
		data: yearPlan.documents[documentIndex]
	});
});

// delete specific document
const deleteDocuments = catchAsync(async (req, res) => {
	const { id, documentId, planYearId } = req.params;

	// Retrieve member
	const member = await ParticipantProfile.findById(id);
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
	createProfile,
	getAllProfiles,
	deleteProfile,
	updateProfile,
	getProfileById,
	uploadProfileImage,
	uploadDocument,
	planYearDocuments,
	updateDocuments,
	archivedDocument,
	deleteDocuments
};
