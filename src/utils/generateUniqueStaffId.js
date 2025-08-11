const Staff = require("@src/app/modules/v1/staff/staff.model");

async function generateUniqueStaffId(name) {
	const nameParts = name.split(" ");
	let initials = "";
	for (const part of nameParts) {
		initials += part.charAt(0).toUpperCase();
	}

	let uniqueStaffId;
	let isUnique = false;
	while (!isUnique) {
		const uniqueNumber = Math.floor(100 + Math.random() * 900); // Generate a random 3-digit number
		uniqueStaffId = initials + uniqueNumber;
		const existingStaff = await Staff.findOne({ staffId: uniqueStaffId });
		if (!existingStaff) {
			isUnique = true;
		}
	}

	return uniqueStaffId;
}

module.exports = generateUniqueStaffId;
