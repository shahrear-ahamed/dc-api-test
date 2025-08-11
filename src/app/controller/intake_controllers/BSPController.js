const BSPModel = require("../../model/intake/BSPModel");

// Get all BSP documents
const getBSPs = async (_req, res) => {
	try {
		const bsps = await BSPModel.find();
		res.status(200).json(bsps);
	} catch (error) {
		res.status(400).json({ error: error.message });
	}
};

// Create a new BSP document
const createBSP = async (req, res) => {
	try {
		const { practitionerEmail } = req.body.BSPDetails;

		// Check if an entry with the same email already exists
		const existingBSP = await BSPModel.findOne({
			"BSPDetails.practitionerEmail": practitionerEmail
		});

		if (existingBSP) {
			return res.status(400).json({ message: "This email already exists" });
		}

		// Create and save the new entry
		const bsp = new BSPModel(req.body);
		await bsp.save();

		res.status(201).json(bsp);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

module.exports = {
	createBSP,
	getBSPs
};
