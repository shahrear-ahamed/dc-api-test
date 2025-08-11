const Disability = require("../model/DisabilityModel");
const catchAsync = require("../../shared/catchAsync");
const sendResponse = require("../../shared/sendResponse");

const createDisability = catchAsync(async (req, res) => {
	const disabilityData = req.body;

	// console.log('Disability Data: ', disabilityData);

	const newDisability = await Disability.create(disabilityData);

	sendResponse(res, {
		statusCode: 201,
		success: true,
		message: "Disability created successfully",
		data: newDisability
	});
});

const getAllDisabilities = catchAsync(async (_req, res) => {
	const disabilities = await Disability.find({}).select("name");

	sendResponse(res, {
		statusCode: 200,
		success: true,
		message: "Disabilities retrieved successfully",
		data: disabilities
	});
});

module.exports = {
	createDisability,
	getAllDisabilities
};
