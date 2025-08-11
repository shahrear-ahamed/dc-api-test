const { default: mongoose } = require("mongoose");
const { StatusCodes } = require("http-status-codes");
const Profile = require("./profile.model");
const ParticipantProfile = require("../participant-profile/participant-profile.model");
const catchAsync = require("@src/shared/catchAsync");
const sendResponse = require("@src/shared/sendResponse");

const createProfile = catchAsync(async (req, res) => {
	const session = await mongoose.startSession();
	session.startTransaction();

	try {
		const {
			firstName,
			lastName,
			preferredName,
			supportType,
			organisation,
			professionalRole,
			email,
			phone,
			address,
			avatar,
			website,
			relationship
		} = req.body;

		const relations = [];

		// Step 1: Prepare relation if supportType is Informal
		if (supportType === "Informal" && relationship && typeof relationship === "object") {
			const { participant, relation, type } = relationship;

			if (!participant && !relation) {
				throw new Error(
					"Both participant and relation must be provided when relationship is sent."
				);
			}

			relations.push({
				participant,
				relation,
				type
			});
		}

		// Step 2: Create profile
		const newProfile = await Profile.create(
			[
				{
					firstName,
					lastName,
					preferredName,
					supportType,
					organisation,
					professionalRole,
					email,
					phone,
					address,
					avatar,
					website,
					relations
				}
			],
			{ session }
		);

		const profile = newProfile[0];

		// Step 3: Push profile._id to participant's careTeamMembers
		if (supportType === "Informal" && relationship && relationship.participant) {
			const updatedParticipant = await ParticipantProfile.findByIdAndUpdate(
				relationship.participant,
				{
					$addToSet: {
						careTeamMembers: {
							profile: profile._id
						}
					}
				},
				{ new: true, session }
			);

			if (!updatedParticipant) {
				throw new Error("Participant not found to assign care team member.");
			}
		}

		await session.commitTransaction();
		session.endSession();

		return sendResponse(res, {
			statusCode: 201,
			success: true,
			message: "Profile created successfully",
			data: profile
		});
	} catch (error) {
		await session.abortTransaction();
		session.endSession();

		return sendResponse(res, {
			statusCode: 400,
			success: false,
			message: error.message || "Failed to create profile"
		});
	}
});

const getAllProfiles = async (req, res) => {
	try {
		const { name, organisation, supportType, relation } = req.query;

		const matchStage = {};

		// Search by name
		if (name) {
			const nameRegex = new RegExp(name, "i");
			matchStage.$or = [
				{ firstName: { $regex: nameRegex } },
				{ lastName: { $regex: nameRegex } },
				{ preferredName: { $regex: nameRegex } }
			];
		}

		// Filter by organisation
		if (organisation) {
			matchStage.organisation = { $regex: new RegExp(organisation, "i") };
		}

		// Filter by supportType
		if (supportType) {
			matchStage.supportType = supportType;
		}

		// Filter by relation.type (e.g., Father, Mother)
		if (relation) {
			matchStage["relations.type"] = {
				$regex: new RegExp(`^${relation}$`, "i")
			};
		}

		const profiles = await Profile.aggregate([
			{ $match: matchStage },

			// Add virtual-like computed fields
			{
				$addFields: {
					link: { $size: { $ifNull: ["$relations", []] } },
					name: {
						$trim: {
							input: {
								$concat: [
									{ $ifNull: ["$firstName", ""] },
									" ",
									{ $ifNull: ["$lastName", ""] },
									" ",
									{ $ifNull: ["$preferredName", ""] }
								]
							}
						}
					}
				}
			}
		]);

		sendResponse(res, {
			statusCode: StatusCodes.OK,
			success: true,
			message: "Profiles retrieved successfully",
			data: profiles
		});
	} catch (error) {
		sendResponse(res, {
			statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
			success: false,
			message: error.message || "Failed to retrieve profiles"
		});
	}
};

const getProfileById = catchAsync(async (req, res) => {
	const { id } = req.params;

	const profile = await Profile.findById(id)
		.populate({
			path: "relations.participant",
			select: [
				"participantInformation.firstName",
				"participantInformation.lastName",
				"participantInformation.preferredName",
				"participantInformation.avatar",
				"planDetails.NDISNumber"
			]
		})
		.lean(); // remove Mongoose overhead

	if (!profile) {
		return sendResponse(res, {
			statusCode: 404,
			success: false,
			message: "Profile not found"
		});
	}

	// Manually compute participant.name
	profile.relations = profile.relations?.map((rel) => {
		if (rel.participant) {
			const info = rel.participant.participantInformation || {};
			rel.participant = {
				_id: rel.participant._id,
				name: `${info.firstName || ""} ${info.lastName || ""} ${info.preferredName || ""}`.trim(),
				preferredName: info.preferredName || "",
				avatar: info.avatar || "",
				NDISNumber: rel.participant.planDetails?.NDISNumber || ""
			};
		}
		return rel;
	});

	// Optional: compute full name of profile
	profile.name =
		`${profile.firstName || ""} ${profile.lastName || ""} ${profile.preferredName || ""}`.trim();

	sendResponse(res, {
		statusCode: 200,
		success: true,
		message: "Profile retrieved successfully",
		data: profile
	});
});

module.exports = {
	createProfile,
	getAllProfiles,
	getProfileById
};
