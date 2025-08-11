// Helper function to deep merge objects while preserving specific fields
export const deepMerge = (target, source) => {
	const result = { ...target };

	for (const key in source) {
		if (Object.hasOwn(source, key)) {
			if (source[key] && typeof source[key] === "object" && !Array.isArray(source[key])) {
				// If it's an object, recursively merge
				result[key] = deepMerge(result[key] || {}, source[key]);
			} else {
				// For primitive values and arrays, directly assign
				result[key] = source[key];
			}
		}
	}

	return result;
};

// Helper function to merge participant data
export function mergeParticipantData(currentParticipant, updateData) {
	const currentData = currentParticipant.toObject();
	const mergedData = {};

	// Deep merge each section
	const sectionsToMerge = [
		"participantInformation",
		"disabilityMedicalCondition",
		"planDetails",
		"ROC",
		"careTeam",
		"weeklyEngagement"
	];

	sectionsToMerge.forEach((section) => {
		if (updateData[section]) {
			mergedData[section] = deepMerge(currentData[section] || {}, updateData[section]);
		}
	});

	// Handle other fields that are not nested objects
	Object.keys(updateData).forEach((key) => {
		if (!sectionsToMerge.includes(key)) {
			mergedData[key] = updateData[key];
		}
	});

	return mergedData;
}

// Helper function to create or update plan year data
export async function createOrUpdatePlanYearData(participant, planYear, existingPlanYear) {
	try {
		// Create or update DocumentHub
		if (!existingPlanYear) {
			// Create new DocumentHub
			const newDocumentHub = {
				planYear: planYear,
				planStatus: "ACTIVE",
				documents: []
			};
			participant.documentHub.push(newDocumentHub);
		} else {
			// Update existing DocumentHub status if needed
			const existingHub = participant.documentHub.find((hub) => hub.planYear === planYear);
			if (existingHub && existingHub.planStatus !== "ACTIVE") {
				existingHub.planStatus = "ACTIVE";
			}
		}

		// Create or update Goals
		const existingGoals = participant.goals?.find((goal) => goal.planYear === planYear);
		if (!existingGoals) {
			const newGoals = {
				planYear: planYear,
				planStatus: "ACTIVE",
				goals: []
			};
			if (!participant.goals) {
				participant.goals = [];
			}
			participant.goals.push(newGoals);
		} else {
			// Update existing Goals status if needed
			if (existingGoals.planStatus !== "ACTIVE") {
				existingGoals.planStatus = "ACTIVE";
			}
		}

		// Create or update CarePlans
		const existingCarePlans = participant.carePlan?.find((plan) => plan.planYear === planYear);
		if (!existingCarePlans) {
			const newCarePlans = {
				planYear: planYear,
				planStatus: "ACTIVE",
				plans: []
			};
			if (!participant.carePlan) {
				participant.carePlan = [];
			}
			participant.carePlan.push(newCarePlans);
		} else {
			// Update existing CarePlans status if needed
			if (existingCarePlans.planStatus !== "ACTIVE") {
				existingCarePlans.planStatus = "ACTIVE";
			}
		}

		// Set other plan years to appropriate status
		updateOtherPlanYearStatuses(participant, planYear);
	} catch (error) {
		console.error("Error creating/updating plan year data:", error);
		throw new Error(`Failed to create plan year data: ${error.message}`);
	}
}

// Helper function to update other plan year statuses
export function updateOtherPlanYearStatuses(participant, activePlanYear) {
	// Update DocumentHub statuses
	participant.documentHub.forEach((hub) => {
		if (hub.planYear !== activePlanYear && hub.planStatus === "ACTIVE") {
			hub.planStatus = "EXPIRED";
		}
	});

	// Update Goals statuses
	if (participant.goals) {
		participant.goals.forEach((goal) => {
			if (goal.planYear !== activePlanYear && goal.planStatus === "ACTIVE") {
				goal.planStatus = "EXPIRED";
			}
		});
	}

	// Update CarePlans statuses
	if (participant.carePlan) {
		participant.carePlan.forEach((plan) => {
			if (plan.planYear !== activePlanYear && plan.planStatus === "ACTIVE") {
				plan.planStatus = "EXPIRED";
			}
		});
	}
}
