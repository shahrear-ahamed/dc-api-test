const twilio = require("twilio");
require("dotenv").config();

// Twilio configuration
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const messagingServiceSid = process.env.TWILIO_MESSAGING_SERVICE_SID;

const client = twilio(accountSid, authToken);

exports.sendSMS = async (req, res) => {
	const { phoneNumber, message } = req.body;

	if (!phoneNumber || !message) {
		return res.status(400).json({ message: "Phone number and message are required." });
	}

	try {
		const smsResponse = await client.messages.create({
			body: message,
			messagingServiceSid: messagingServiceSid,
			to: phoneNumber
		});

		res.status(200).json({ message: "SMS sent successfully!", smsResponse });
	} catch (error) {
		console.error("Error sending SMS:", error);
		res.status(500).json({ message: "Failed to send SMS", error });
	}
};
