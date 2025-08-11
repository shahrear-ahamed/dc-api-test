const User = require("../model/User");
const bcrypt = require("bcrypt");
const dotenv = require("dotenv");
dotenv.config();
const jwt = require("jsonwebtoken");
const hasRequiredAccess = require("../../utils/userPermission");
const emailTemplates = require("../../utils/emailTemplates");
const StaffModel = require("../model/StaffModel");
const { sendEmail } = require("@src/utils/email");

const registerUser = async (req, res) => {
	const {
		name,
		email,
		password,
		position,
		department,
		reportingManager,
		permissionLevel,
		access,
		userId,
		employeeId,
		isStaff = false
	} = req.body;

	const { permissionLevel: pl } = await hasRequiredAccess(userId, "Settings");

	if (pl !== "Global Admin") {
		return res.status(403).json({ message: "You do not have permission to access this resource" });
	}

	if (
		!name ||
		!email ||
		!password ||
		!department ||
		!reportingManager ||
		!permissionLevel ||
		!access ||
		!employeeId
	) {
		return res.status(400).json({ message: "please provide all the information" });
	}

	try {
		const user = await User.findOne({ email });

		if (user) return res.status(400).json({ message: "User already exists" });

		const hashedPassword = await bcrypt.hash(password, 12);

		const newUser = await User.create({
			name,
			email,
			password: hashedPassword,
			position,
			department,
			reportingManager,
			permissionLevel,
			access,
			employeeId,
			isStaff // Set isStaff based on the parameter
		});

		// Only send email if not creating from staff (to avoid duplicate emails)
		if (!isStaff) {
			const emailContent = emailTemplates.welcomeEmail(name, department, position, email, password);

			// Send email
			await sendEmail(email, "🎉 Welcome to Decent Care Portal", emailContent);
		}

		// Return the user object instead of sending response if called from staff creation
		if (isStaff) {
			return newUser;
		}

		res.status(201).json({ newUser });
	} catch (error) {
		console.log(error);
		if (isStaff) {
			throw error; // Re-throw error for staff controller to handle
		}
		res.status(500).json({ message: "Error creating user", error: error.message });
	}
};

const getAllUser = async (_req, res) => {
	const users = await User.find().select("-password");

	if (!users || users.length === 0) {
		return res.status(204).json({ message: "No Users found" });
	}

	// Optional: populate staff data for staff users
	const usersWithStaff = await Promise.all(
		users.map(async (user) => {
			if (user.isStaff) {
				const staff = await StaffModel.findOne({ user: user._id });
				return { ...user.toObject(), staff };
			}
			return user;
		})
	);

	res.json(usersWithStaff);
};

const getUserById = async (req, res) => {
	const { id } = req.params;

	const user = await User.findById(id).select("-password");
	if (!user) return res.status(204).json({ message: "No User found" });

	let staff = null;
	if (user.isStaff) {
		staff = await StaffModel.findOne({ user: user._id });
	}

	res.json({
		...user.toObject(),
		staff
	});
};

const updateUser = async (req, res) => {
	const {
		id,
		name,
		position,
		permissionLevel,
		reportingManager,
		department,
		access,
		userId,
		employeeId
	} = req.body;

	const { permissionLevel: pl } = await hasRequiredAccess(userId, "Settings");

	if (pl !== "Global Admin") {
		return res.status(403).json({ message: "You do not have permission to access this resource" });
	}

	if (!id) {
		return res.status(400).json({ message: "User ID is required." });
	}

	try {
		// Validate if the user exists
		const existingUser = await User.findById(id);
		if (!existingUser) {
			return res.status(404).json({ message: "User not found." });
		}

		// Update user fields
		existingUser.name = name || existingUser.name;
		existingUser.position = position || existingUser.position;
		existingUser.permissionLevel = permissionLevel || existingUser.permissionLevel;
		existingUser.reportingManager = reportingManager || existingUser.reportingManager;
		existingUser.department = department?.length ? department : existingUser.department;
		existingUser.access = access?.length ? access : existingUser.access;
		existingUser.employeeId = employeeId || existingUser.employeeId;

		return res.status(200).json({ message: "User updated successfully." });
	} catch (error) {
		console.error("Error updating user:", error);
		return res.status(500).json({ message: "Internal server error." });
	}
};

const deleteUser = async (req, res) => {
	if (!req?.body?.id) {
		return res.status(400).json({ message: "ID parameter required" });
	}

	const user = await User.findOne({ _id: req.body.id }).exec();
	if (!user) {
		return res.status(204).json({ message: `${req.body.id} not found` });
	}

	const result = await User.deleteOne({ _id: req.body.id });
	res.json(result);
};

const login = async (req, res) => {
	try {
		const { email, password } = req.body;

		const user = await User.findOne({ email });
		if (!user) return res.status(404).json({ message: "No user found" });

		const isPasswordValid = await bcrypt.compare(password, user.password);
		if (!isPasswordValid) {
			return res.status(404).json({ message: "Password or email incorrect" });
		}

		const token = jwt.sign({ _id: user._id }, process.env.SECRET_KEY, {
			expiresIn: "90d"
		});

		// Fetch staff data if user is staff
		let staff = null;
		if (user.isStaff) {
			staff = await StaffModel.findOne({ user: user._id });
		}

		res.status(200).json({
			status: "success",
			token,
			message: "Logged in Successfully",
			user: {
				_id: user._id,
				name: user.name,
				email: user.email,
				position: user.position,
				department: user.department,
				reportingManager: user.reportingManager,
				permissionLevel: user.permissionLevel,
				access: user.access,
				isStaff: user.isStaff,
				staff // include staff data if available
			}
		});
	} catch (error) {
		console.error(error);
		res.status(500).json({ message: "Login failed" });
	}
};

// Generate Reset Password Token and Send Email
const forgetPassword = async (req, res) => {
	try {
		const { email } = req.body;
		const user = await User.findOne({ email });

		if (!user) {
			return res.status(404).json({ message: "User not found" });
		}

		const resetToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
			expiresIn: "1h"
		});

		const resetUrl = `${process.env.DECENT_CARE_PORTAL_URL}/reset-password/${resetToken}`;

		const emailContent = emailTemplates.forgetPasswordEmail(user.name, resetUrl);

		// Send email
		await sendEmail(email, "Password Reset Request", emailContent);

		return res.status(200).json({ message: "Password reset link sent to your email" });
	} catch (error) {
		console.error(error);
		return res.status(500).json({ message: "Server error" });
	}
};
// Reset Password Function
const resetPassword = async (req, res) => {
	const { token, newPassword } = req.body;
	try {
		// Verify the token
		const decoded = jwt.verify(token, process.env.JWT_SECRET);
		const user = await User.findById(decoded.id);

		if (!user) {
			return res.status(404).json({ message: "User not found" });
		}

		// Hash the new password and save it
		const hashedPassword = await bcrypt.hash(newPassword, 12);
		user.password = hashedPassword;
		await user.save();

		return res.status(200).json({ message: "Password reset successfully" });
	} catch (error) {
		console.error(error);
		return res.status(400).json({ message: "Invalid or expired token" });
	}
};

module.exports = {
	getAllUser,
	getUserById,
	registerUser,
	updateUser,
	deleteUser,
	login,
	forgetPassword,
	resetPassword
};
