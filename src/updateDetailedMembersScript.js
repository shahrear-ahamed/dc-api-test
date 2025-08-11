const mongoose = require("mongoose");
const DetailedMember = require("./model/DetailedMember");
const careViewBudget = require("./utils/careViewBudget");
require("dotenv").config();

// Function to update all members in the database with careViewBudget data
const updateDetailedMembers = async () => {
	try {
		// Fetch all detailed members from the database
		const detailedMembers = await DetailedMember.find({});
		console.log(`Found ${detailedMembers.length} members to update`);

		let successCount = 0;
		let failureCount = 0;

		// Map each member to a promise that fetches details from careViewBudget
		const memberUpdates = await Promise.all(
			detailedMembers.map(async (member) => {
				try {
					console.log(`Fetching details for member ${member.ndis}...`);
					const memberInfo = await careViewBudget(member.ndis);
					successCount++;
					console.log(`Successfully fetched details for member ${member.ndis}`);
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

		// Filter out any null values (failed API calls)
		const validUpdates = memberUpdates.filter((update) => update !== null);

		// Use bulkWrite to perform all updates in one database operation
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
const runScript = async () => {
	try {
		// Connect to MongoDB
		await mongoose.connect(process.env.DB_URL, {
			useNewUrlParser: true,
			useUnifiedTopology: true
		});
		console.log("Connected to MongoDB");

		// Run the update function
		await updateDetailedMembers();
	} catch (error) {
		console.error("Error running the script:", error.message);
	}
};

// Execute the script
runScript();
