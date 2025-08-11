const User = require("@src/app/modules/v1/auth/auth.model");

const hasRequiredAccess = async (userId, requiredAccess) => {
	try {
		// Fetch the user from the database by ID
		const user = await User.findById(userId);

		// If user is not found, return false
		if (!user) {
			console.error(`User with ID ${userId} not found.`);
			return {
				hasPermission: false,
				permissionLevel: "None"
			};
		}

		// Check if the user is a Global Admin
		if (user.permissionLevel === "Global Admin") {
			return {
				hasPermission: true,
				permissionLevel: user.permissionLevel || "None"
			};
		}

		// Check if the required access exists in the user's access array
		return {
			hasPermission: user.access.includes(requiredAccess),
			permissionLevel: user.permissionLevel || "None"
		};
	} catch (error) {
		console.error("Error checking user access:", error);
		throw new Error("An error occurred while checking user access.");
	}
};

module.exports = hasRequiredAccess;
