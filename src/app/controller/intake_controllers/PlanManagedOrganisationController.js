const PlanManagedOrganisation = require("../../model/intake/planManagedOrganisationModel");

// Get all plan managed organisations
const getPlanManagedOrganisations = async (_req, res) => {
	try {
		const planManagedOrganisations = await PlanManagedOrganisation.find();
		res.status(200).json(planManagedOrganisations);
	} catch (error) {
		res.status(400).json({ error: error.message });
	}
};

// Create a new plan managed organisation
const createPlanManagedOrganisation = async (req, res) => {
	try {
		const newOrganisation = new PlanManagedOrganisation(req.body); // Use a different variable name
		await newOrganisation.save();
		res.status(200).json(newOrganisation);
	} catch (error) {
		console.log(error);
		if (error.code === 11000) {
			// Duplicate key error code
			res.status(400).json({ error: "Email already exists" });
		} else {
			res.status(400).json({ error: error.message });
		}
	}
};

module.exports = {
	createPlanManagedOrganisation,
	getPlanManagedOrganisations
};
