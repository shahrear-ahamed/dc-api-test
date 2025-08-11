const BusinessImpact = require("../../model/Insights/businessImpact");

const getAllBusinessImpacts = async (req, res) => {
	const { associatedDepartment } = req.query;
	try {
		let businessImpacts;
		if (associatedDepartment) {
			// Return business impacts that match the department or are default
			businessImpacts = await BusinessImpact.find({
				$or: [{ associatedDepartment }, { associatedDepartment: "default" }]
			});
		} else {
			// If no department specified, return all business impacts
			businessImpacts = await BusinessImpact.find();
		}
		res.status(200).json(businessImpacts);
	} catch (error) {
		res.status(500).json({
			message: "Error fetching business impacts",
			error: error.message
		});
	}
};

const createNewBusinessImpact = async (req, res) => {
	try {
		const { name, createdBy, associatedDepartment } = req.body;

		// Validate required fields
		if (!name || !createdBy) {
			return res.status(400).json({ message: "BusinessImpact name and creator are required" });
		}

		const newBusinessImpact = new BusinessImpact({
			name,
			createdBy,
			associatedDepartment: associatedDepartment || "default"
		});

		const savedBusinessImpact = await newBusinessImpact.save();
		res.status(201).json(savedBusinessImpact);
	} catch (error) {
		res.status(500).json({
			message: "Error creating business impact",
			error: error.message
		});
	}
};

const updateBusinessImpact = async (req, res) => {
	try {
		const { id } = req.params;
		const { name, associatedDepartment } = req.body;

		const updatedBusinessImpact = await BusinessImpact.findByIdAndUpdate(
			id,
			{ name, associatedDepartment },
			{ new: true }
		);

		if (!updatedBusinessImpact) {
			return res.status(404).json({ message: "BusinessImpact not found" });
		}

		res.status(200).json(updatedBusinessImpact);
	} catch (error) {
		res.status(500).json({
			message: "Error updating business impact",
			error: error.message
		});
	}
};

const deleteBusinessImpact = async (req, res) => {
	try {
		const { id } = req.params;

		const deletedBusinessImpact = await BusinessImpact.findByIdAndDelete(id);

		if (!deletedBusinessImpact) {
			return res.status(404).json({ message: "BusinessImpact not found" });
		}

		res.status(200).json({ message: "BusinessImpact deleted successfully" });
	} catch (error) {
		res.status(500).json({
			message: "Error deleting business impact",
			error: error.message
		});
	}
};

module.exports = {
	getAllBusinessImpacts,
	createNewBusinessImpact,
	updateBusinessImpact,
	deleteBusinessImpact
};
