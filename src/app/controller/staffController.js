const bcrypt = require("bcrypt");
const StaffModel = require("../model/StaffModel");
const DetailedMember = require("../model/DetailedMember");
const jwt = require("jsonwebtoken");
const emailTemplates = require("../../utils/emailTemplates");
const verifyAccessToken = require("../../utils/verifyAccessToken");
const { registerUser } = require("./authController");
const { sendEmail } = require("@src/utils/email");

// Get all staff with populated user data
const getAllStaff = async (_req, res) => {
	try {
		const sortOrder = { _id: -1 };
		const staff = await StaffModel.find()
			.populate({
				path: "user",
				select: "-password"
			})
			.sort(sortOrder);
		res.status(200).json(staff);
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

// Get a specific staff by ID with populated user data
const getStaffById = async (req, res) => {
	try {
		const staff = await StaffModel.findById(req.params.id).populate("user"); // Populate user data
		if (!staff) return res.status(404).json({ message: "Staff not found" });
		res.status(200).json(staff);
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

const updateStaff = async (req, res) => {
	try {
		const staff = await StaffModel.findByIdAndUpdate(req.params.id, req.body, {
			new: true
		});
		if (!staff) return res.status(404).json({ message: "Staff not found" });
		res.status(200).json(staff);
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

const deleteStaff = async (req, res) => {
	try {
		const staff = await StaffModel.findByIdAndDelete(req.params.id);
		if (!staff) return res.status(404).json({ message: "Staff not found" });
		res.status(200).json({ message: "Staff deleted successfully" });
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

const createStaff = async (req, res) => {
	try {
		const {
			// User data
			name,
			email,
			password,
			department,
			access,
			employeeId,
			reportingManager,
			permissionLevel,

			// Staff specific data
			staffGender,
			staffDOB,
			staffPhone,
			fullAddress,
			street,
			suburb,
			state,
			postCode,
			city,
			country,
			lat,
			lng,
			joiningDate
		} = req.body;

		const userId = req.user._id; // Get the user ID from the authenticated user

		// First create the user by calling registerUser function
		const userData = {
			name,
			email,
			password,
			position: req.body.staffPosition || "Staff",
			department,
			reportingManager,
			permissionLevel,
			access,
			userId,
			employeeId,
			isStaff: true // Mark as staff user
		};

		// Call registerUser function internally
		const newUser = await registerUser({ body: userData }, null);

		if (!newUser || !newUser._id) {
			return res.status(400).json({ message: "Failed to create user" });
		}

		// Create staff with user reference
		const newStaff = new StaffModel({
			user: newUser._id, // Reference to the created user
			staffGender,
			staffDOB,
			staffPhone,
			address: {
				fullAddress,
				street,
				suburb,
				state,
				postCode,
				city,
				country,
				lat,
				lng
			},
			joiningDate,
			meetingSchedules: [] // Initialize empty meeting schedules
		});

		await newStaff.save();

		// Send welcome email for staff
		const emailContent = emailTemplates.welcomeEmail(name, department, "Staff", email, password);

		await sendEmail(email, "🎉 Welcome to Decent Care Portal", emailContent);

		// Populate the user data in response
		const populatedStaff = await StaffModel.findById(newStaff._id).populate("user");

		res.status(200).json({
			message: "Staff created successfully",
			staff: populatedStaff
		});
	} catch (error) {
		console.log(error);

		if (error.code === 11000) {
			if (error.keyPattern.email) {
				return res.status(400).json({
					message: "This email already exists"
				});
			}
			if (error.keyPattern.user) {
				return res.status(400).json({
					message: "Staff already exists for this user"
				});
			}
		}

		res.status(500).json({
			message: "An unexpected error occurred while creating staff.",
			error: error.message
		});
	}
};

const setStaffPassword = async (req, res) => {
	try {
		const { id } = req.params;
		const { password } = req.body;

		if (!password) {
			return res.status(400).json({ message: "Password is required" });
		}

		// Hash the password
		const hashedPassword = await bcrypt.hash(password, 12);

		// Update the staff record with the new password
		// Use a projection to exclude the password from the returned document
		const updatedStaff = await StaffModel.findByIdAndUpdate(
			id,
			{ password: hashedPassword },
			{
				new: true,
				// Don't return the password field
				select: "-password"
			}
		);

		if (!updatedStaff) {
			return res.status(404).json({ message: "Staff not found" });
		}

		// Only return success status and hasPassword flag
		res.status(200).json({
			message: "Password set successfully",
			hasPassword: true
		});
	} catch (error) {
		console.error("Error setting staff password:", error);
		res.status(500).json({ message: error.message });
	}
};

const passwordExists = async (req, res) => {
	try {
		const { id } = req.params;

		// Query the staff but only retrieve the _id field if password exists
		const staff = await StaffModel.findById(id, "_id password");

		if (!staff) {
			return res.status(404).json({ message: "Staff not found" });
		}

		// Return only whether a password exists
		const hasPassword = !!staff.password;

		res.status(200).json({ hasPassword });
	} catch (error) {
		console.error("Error checking staff password:", error);
		res.status(500).json({ message: error.message });
	}
};

// Staff login system
const staffLogin = async (req, res) => {
	try {
		const { email, password } = req.body;

		// Validate input
		if (!email || !password) {
			return res.status(400).json({ message: "Email and password are required" });
		}

		// Find staff by email
		const user = await StaffModel.findOne({ staffEmail: email }).select(
			"staffEmail password staffName staffState"
		);

		if (!user?.staffEmail) {
			return res.status(401).json({ message: "Invalid email or password" });
		}

		// Compare password
		const isMatch = await bcrypt.compare(password, user.password);

		if (!isMatch) {
			return res.status(401).json({ message: "Invalid email or password" });
		}

		const updatedUser = {
			name: user?.staffName,
			email: user?.staffEmail,
			state: user?.staffState,
			staffId: user?._id
		};

		// Generate JWT token
		const token = jwt.sign({ _id: user._id }, process.env.SECRET_KEY, {
			expiresIn: "90d"
		});

		// Send token and minimal user info
		res.status(200).json({
			status: "success",
			message: "Login successful",
			token,
			user: updatedUser
		});
	} catch (error) {
		console.error("Login error:", error);
		res.status(500).json({ message: "Server error" });
	}
};

const forgetPassword = async (req, res) => {
	try {
		const { email } = req.body;

		if (!email) {
			return res.status(400).json({ message: "Email must be require" });
		}

		const user = await StaffModel.findOne({ staffEmail: email });

		if (!user) {
			return res.status(404).json({ message: "User not found" });
		}

		const resetToken = jwt.sign({ id: user._id }, process.env.SECRET_KEY, {
			expiresIn: "1h"
		});

		const resetUrl = `${process.env.DECENT_CARE_APP_URL}/reset-password/${resetToken}`;

		const emailContent = emailTemplates.forgetPasswordEmail(user.staffName, resetUrl);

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
	const { token, password } = req.body;
	try {
		// Verify the token
		const decoded = verifyAccessToken(token);

		if (!decoded) {
			return res.status(401).json({ message: "Session time expired" });
		}

		const user = await StaffModel.findById(decoded.id);

		if (!user) {
			return res.status(404).json({ message: "User not found" });
		}

		// Hash the new password and save it
		const hashedPassword = await bcrypt.hash(password, parseInt(process.env.SALT));
		user.password = hashedPassword;
		await user.save();

		return res.status(200).json({ message: "Password reset successfully" });
	} catch (error) {
		console.error(error);
		return res.status(400).json({ message: "Invalid or expired token" });
	}
};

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

		// Verify the participant exists in the database
		const participant = await DetailedMember.findById(participantId).select("_id");

		// Verify the staff exists in the database
		const staff = await StaffModel.findById(staffId).select("_id");

		if (!participant) {
			return res.status(404).json({
				success: false,
				message: "Participant not found"
			});
		}

		// Add the kilometer report to the participant's records
		const updatedParticipant = await DetailedMember.findByIdAndUpdate(
			participantId,
			{
				$push: {
					kilometerTraveledService: {
						Description: description,
						dateOfService: travelDate,
						Quantity: kilometersTraveled,
						staffName: staffName,
						signature: signature
					}
				}
			},
			{ new: true }
		).select("kilometerTraveledService");

		// Add the kilometer report to the staff's records
		const _updatedStaff = await StaffModel.findByIdAndUpdate(
			staffId,
			{
				$push: {
					kilometerTraveledService: {
						Description: description,
						dateOfService: travelDate,
						Quantity: kilometersTraveled,
						staffName: staffName,
						signature: signature,
						participantName: req.body.participant?.label,
						participantId: req.body.participant?.value
					}
				}
			},
			{ new: true }
		).select("kilometerTraveledService");

		if (!staff) {
			return res.status(404).json({
				success: false,
				message: "Staff not found"
			});
		}

		return res.status(201).json({
			success: true,
			data: {
				updatedParticipant,
				staff
			},
			message: "Travel log created successfully"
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

module.exports = {
	getAllStaff,
	getStaffById,
	updateStaff,
	deleteStaff,
	createStaff,
	setStaffPassword,
	passwordExists,
	staffLogin,
	forgetPassword,
	resetPassword,
	createTravelLog
};
