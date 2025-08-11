const DetailedMember = require("@src/app/modules/v1/detailed-member/detailed-member.model");
const Staff = require("@src/app/modules/v1/staff/staff.model");

const clearDetailedMemberFields = async () => {
	try {
		const detailedMemberResult = await DetailedMember.updateMany(
			{},
			{
				$set: {
					providerTraveledService: [],
					kilometerTraveledService: [],
					providedServices: [],
					totalExpenditure: 0
				}
			}
		);
		const staffResult = await Staff.updateMany(
			{},
			{
				$set: {
					providerTraveledService: [],
					kilometerTraveledService: [],
					providedServices: [],
					totalServiceCost: 0
				}
			}
		);
		console.log("Update successful:", detailedMemberResult, staffResult);
	} catch (error) {
		console.error("Error updating DetailedMember documents:", error);
	}
};

// Use module.exports to export the function
module.exports = clearDetailedMemberFields;
