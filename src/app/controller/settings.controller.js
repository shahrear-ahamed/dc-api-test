const catchAsync = require("../../shared/catchAsync");
const sendResponse = require("../../shared/sendResponse");
const Settings = require("../model/Settings");
const { StatusCodes } = require("http-status-codes");

const createProfileSettings = catchAsync(async (req, res) => {
	try {
		const { professionalRole, informalRelation } = req.body;

		// Validate at least one field is provided
		if (!professionalRole && !informalRelation) {
			return sendResponse(res, {
				statusCode: StatusCodes.BAD_REQUEST,
				success: false,
				message: "At least one of professionalRole or informalRelation is required."
			});
		}

		// Create new settings document
		const newSetting = await Settings.create({
			profileSettings: {
				professionalRole: professionalRole || [],
				informalRelation: informalRelation || []
			}
		});

		sendResponse(res, {
			statusCode: StatusCodes.CREATED,
			success: true,
			message: "Profile Settings created successfully",
			data: newSetting
		});
	} catch (error) {
		sendResponse(res, {
			statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
			success: false,
			message: error.message || "Something went wrong"
		});
	}
});

const getProfileSettings = catchAsync(async (_req, res) => {
	try {
		const profileSettings = await Settings.find();

		sendResponse(res, {
			statusCode: StatusCodes.OK,
			success: true,
			message: "Profile Settings retrieve successfully",
			data: profileSettings
		});
	} catch (error) {
		sendResponse(res, {
			statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
			success: false,
			message: error.message || "INTERNAL_SERVER_ERROR"
		});
	}
});

module.exports = { createProfileSettings, getProfileSettings };
