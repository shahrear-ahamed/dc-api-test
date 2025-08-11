const alliedHealthModel = require("../../model/intake/alliedHealthModel");

// Get all allied health documents
const getAlliedHealth = async (_req, res) => {
	try {
		const alliedHealth = await alliedHealthModel.find();
		res.status(200).json(alliedHealth);
	} catch (error) {
		res.status(400).json({ error: error.message });
	}
};

// Create a new allied health document
const createAlliedHealth = async (req, res) => {
	try {
		const { email } = req.body;
		const existingAlliedHealth = await alliedHealthModel.findOne({ email });
		if (existingAlliedHealth) {
			return res.status(400).json({ message: "This email already exists" });
		}
		const alliedHealth = new alliedHealthModel(req.body);
		await alliedHealth.save();
		res.status(200).json(alliedHealth);
	} catch (error) {
		console.log(error);
		res.status(400).json({ message: error.message });
	}
};

module.exports = {
	createAlliedHealth,
	getAlliedHealth
};
