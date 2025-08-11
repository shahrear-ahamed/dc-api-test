const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
	service: "gmail",
	auth: {
		user: process.env.GMAIL_USER_ACCOUNT,
		pass: process.env.GMAIL_USER_PASSWORD
	}
});

const sendEmail = async (to, subject, html) => {
	try {
		const mailOptions = {
			from: process.env.GMAIL_USER_ACCOUNT,
			to,
			subject,
			html
		};

		await transporter.sendMail(mailOptions);
		console.log(`Email sent successfully to ${to}`);
	} catch (error) {
		console.error("Error sending email:", error);
	}
};

module.exports = { sendEmail, transporter };
