const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransporter({
	service: "gmail",
	auth: {
		user: process.env.EMAIL_USER || "decentcareportal@gmail.com",
		pass: process.env.EMAIL_PASSWORD
	}
});

const _sendWelcomeEmail = (req, _res) => {
	const _addRate = () => {
		const _priceRange = {
			weekday: 65.47,
			saturday: 92.12,
			sunday: 118.78,
			publicHoliday: 145.44,
			evening: 72.13,
			sleepOver: 276.27,
			sleepOverActive: 73.46,
			staWeekday: 2033.53,
			staSaturday: 2598.81,
			staSunday: 3291.21,
			staPublicHoliday: 3983.61,
			silWeekday: 65.47,
			silEvening: 72.13,
			silSleepOver: 276.27,
			silSleepActive: 73.46,
			silSaturday: 92.12,
			silSunday: 118.78,
			skillDevelopment: 74.63,
			km: 1,
			cos: 100.14,
			rc: 98.3
		};
		return _priceRange;
	};

	const mailOptions = {
		from: "decentcareportal@gmail.com",
		to: req.body.email,
		subject: "🎉 Welcome to Decent Care Portal",
		html: ` 
      <h1>Welcome to Decent Care Portal</h1>
      <p>👋 Hi ${req.body.name}</p>
      <p>Department: ${req.body.department}</p>
      <p>We're glad to have you on board. Here's some information to get you started:</p>
      <ul>
        <li>Save your Password some where safe</li>
        <li>If you forget your password you will need to contact operation@decentcare.com.au or your manager</li>
        <li>It might take one business day for the operations team to reset your password</li>
        <li>Do not share your password with anyone</li>
      </ul>
      <hr/>
      <h4>Your Credentials 🪪 </h4>
      <p>Email : ${req.body.email}</p>
      <p>Password :<Strong> ${req.body.password}</Strong></p>
      <hr/>
      <p>Login to 💻 <a href="https://www.decentcareportal.com.au">www.decentcareportal.com.au</a> </p>
      <p>If you have any questions, feel free to contact your manager.</p>
      <br/>
      <p>Best Regards,</p>
      <p>Operations Team</p>
    `
	};

	transporter.sendMail(mailOptions, (error, info) => {
		if (error) {
			console.log(error);
		} else {
			console.log(`Email sent: ${info.response}`);
		}
	});
};
