const config = require("@src/config");
const catchAsync = require("@src/shared/catchAsync");
const sendResponse = require("@src/shared/sendResponse");
const { StatusCodes } = require("http-status-codes");
const twilio = require("twilio");

const client = twilio(config.twilio.accountSid, config.twilio.authToken);

// Get All
const sendSMS = catchAsync(async (req, res) => {
	const { phoneNumber, message } = req.body;

	if (!phoneNumber || !message) {
		return res.status(400).json({ message: "Phone number and message are required." });
	}

	try {
		const smsResponse = await client.messages.create({
			to: phoneNumber,
			messagingServiceSid: config.twilio.messagingServiceSid,
			body: message
		});

		sendResponse(res, {
			statusCode: StatusCodes.OK,
			success: true,
			message: "SMS send successfully!",
			data: smsResponse
		});
	} catch (error) {
		console.error("Error sending SMS:", error);
		sendResponse(res, {
			statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
			success: false,
			message: "Failed to send SMS",
			errorMessages: error.message
		});
	}
});

module.exports = {
	sendSMS
};
