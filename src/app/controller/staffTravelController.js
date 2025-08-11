const StaffTravelModel = require("../model/StaffTravelModel");
const catchAsync = require("../../shared/catchAsync");

const createTravelLog = async (req, res) => {
	try {
		const {
			participantId,
			travelDate,
			kilometersTraveled,
			staffId,
			signature,
			description,
			staffName
		} = req.body;

		// Validate required fields
		if (!participantId || !travelDate || !kilometersTraveled || !signature) {
			return res.status(400).json({
				success: false,
				message: "Missing required fields"
			});
		}

		// Create a new travel log entry
		const travelLog = new StaffTravelModel({
			participantId,
			travelDate,
			kilometersTraveled,
			staffId,
			signature,
			description,
			staffName
		});

		// Save the entry to the database
		await travelLog.save();

		return res.status(201).json({
			success: true,
			message: "Travel log created successfully",
			data: travelLog
		});
	} catch (error) {
		console.error("Error creating travel log:", error);
		return res.status(500).json({
			success: false,
			message: "Server error",
			error: error.message
		});
	}
};

const getAllTravels = catchAsync(async (_req, res) => {
	try {
		const travelLogs = await StaffTravelModel.find();

		return res.status(200).json({
			success: true,
			data: travelLogs
		});
	} catch (error) {
		console.error("Error fetching staff travel logs:", error);
		return res.status(500).json({
			success: false,
			message: "Server error",
			error: error.message
		});
	}
});

const getTravelLogsByStaffId = async (req, res) => {
	try {
		const { staffId } = req.params;

		if (!staffId) {
			return res.status(400).json({
				success: false,
				message: "staffId is required"
			});
		}

		const travelLogs = await StaffTravelModel.find({ staffId }).sort({
			travelDate: -1
		});

		return res.status(200).json({
			success: true,
			data: travelLogs
		});
	} catch (error) {
		console.error("Error fetching staff travel logs:", error);
		return res.status(500).json({
			success: false,
			message: "Server error",
			error: error.message
		});
	}
};

const getTravelLogsByParticipantId = async (req, res) => {
	try {
		const { participantId } = req.params;

		if (!participantId) {
			return res.status(400).json({
				success: false,
				message: "participantId is required"
			});
		}

		const travelLogs = await StaffTravelModel.find({ participantId }).sort({
			travelDate: -1
		});

		return res.status(200).json({
			success: true,
			data: travelLogs
		});
	} catch (error) {
		console.error("Error fetching participant travel logs:", error);
		return res.status(500).json({
			success: false,
			message: "Server error",
			error: error.message
		});
	}
};

module.exports = {
	createTravelLog,
	getAllTravels,
	getTravelLogsByStaffId,
	getTravelLogsByParticipantId
};
