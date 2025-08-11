const catchAsync = require("@src/shared/catchAsync");
const sendResponse = require("@src/shared/sendResponse");
const { StatusCodes } = require("http-status-codes");
const Disability = require("./disability.model");

const createDisability = catchAsync(async (req, res) => {
	const disabilityData = req.body;

	const newDisability = await Disability.create(disabilityData);

	sendResponse(res, {
		statusCode: StatusCodes.CREATED,
		success: true,
		message: "Disability created successfully",
		data: newDisability
	});
});

const getAllDisabilities = catchAsync(async (_req, res) => {
	const disabilities = await Disability.find({}).select("name");

	sendResponse(res, {
		statusCode: StatusCodes.OK,
		success: true,
		message: "Disabilities retrieved successfully",
		data: disabilities
	});
});

module.exports = {
	createDisability,
	getAllDisabilities
};
