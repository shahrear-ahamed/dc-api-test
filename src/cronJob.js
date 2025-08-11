const cron = require("node-cron");
const DetailedMember = require("./model/DetailedMember");
const careViewBudget = require("./utils/careViewBudget");
const connectDB = require("./config/DBConfig");
require("dotenv").config();

// Function to update all members in the database with careViewBudget data
const updateDetailedMembers = async () => {
	try {
		const detailedMembers = await DetailedMember.find({});
		console.log(`Found ${detailedMembers.length} members to update`);

		let successCount = 0;
		let failureCount = 0;

		const memberUpdates = await Promise.all(
			detailedMembers.map(async (member) => {
				try {
					// Fetch member info from the API
					const memberInfo = await careViewBudget(member.ndis);

					// Skip update if memberInfo is not found
					if (!memberInfo) {
						console.warn(`No memberInfo found for ${member.ndis}, skipping update.`);
						failureCount++;
						return null;
					}

					successCount++;
					return {
						updateOne: {
							filter: { _id: member._id },
							update: { $set: { details: memberInfo } }
						}
					};
				} catch (error) {
					failureCount++;
					console.error(`Failed to fetch details for member ${member.ndis}:`, error.message);
					return null; // Skip update if fetching details fails
				}
			})
		);

		// Filter out null updates
		const validUpdates = memberUpdates.filter((update) => update !== null);

		if (validUpdates.length > 0) {
			await DetailedMember.bulkWrite(validUpdates);
			console.log(`Update summary:
        - Total members: ${detailedMembers.length}
        - Successful updates: ${successCount}
        - Failed updates: ${failureCount}
        - Applied updates: ${validUpdates.length}`);
		} else {
			console.log("No updates applied. All API calls failed or returned no valid data.");
		}
	} catch (error) {
		console.error("Error updating members:", error.message);
	}
};

// Connect to MongoDB and run the update function
const runUpdateJob = async () => {
	try {
		connectDB();
		await updateDetailedMembers();
	} catch (error) {
		console.error("Error running the update job:", error.message);
	}
};

// Schedule the update job to run every 12 hours
cron.schedule("0 */12 * * *", () => {
	console.log("Running scheduled update job...");
	runUpdateJob();
});

// Run it once when the server starts
// runUpdateJob();
