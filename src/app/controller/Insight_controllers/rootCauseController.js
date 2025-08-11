const RootCause = require("../../model/Insights/rootCause");

const getAllRootCauses = async (req, res) => {
	const { associatedDepartment } = req.query;
	try {
		let rootCauses;
		if (associatedDepartment) {
			// Return root causes that match the department or are default
			rootCauses = await RootCause.find({
				$or: [{ associatedDepartment }, { associatedDepartment: "default" }]
			});
		} else {
			// If no department specified, return all root causes
			rootCauses = await RootCause.find();
		}
		res.status(200).json(rootCauses);
	} catch (error) {
		res.status(500).json({ message: "Error fetching root causes", error: error.message });
	}
};

const createNewRootCause = async (req, res) => {
	try {
		const { name, createdBy, associatedDepartment } = req.body;

		// Validate required fields
		if (!name || !createdBy) {
			return res.status(400).json({ message: "RootCause name and creator are required" });
		}

		const newRootCause = new RootCause({
			name,
			createdBy,
			associatedDepartment: associatedDepartment || "default"
		});

		const savedRootCause = await newRootCause.save();
		res.status(201).json(savedRootCause);
	} catch (error) {
		res.status(500).json({ message: "Error creating root cause", error: error.message });
		console.log(error);
	}
};

const deleteRootCause = async (req, res) => {
	try {
		const { id } = req.params;

		const deletedRootCause = await RootCause.findByIdAndDelete(id);

		if (!deletedRootCause) {
			return res.status(404).json({ message: "RootCause not found" });
		}

		res.status(200).json({ message: "RootCause deleted successfully", deletedRootCause });
	} catch (error) {
		res.status(500).json({ message: "Error deleting root cause", error: error.message });
	}
};

const updateRootCause = async (req, res) => {
	try {
		const { id } = req.params;
		const updates = req.body;

		const updatedRootCause = await RootCause.findByIdAndUpdate(
			id,
			{ $set: updates },
			{ new: true, runValidators: true }
		);

		if (!updatedRootCause) {
			return res.status(404).json({ message: "RootCause not found" });
		}

		res.status(200).json(updatedRootCause);
	} catch (error) {
		res.status(500).json({ message: "Error updating root cause", error: error.message });
	}
};

module.exports = {
	getAllRootCauses,
	createNewRootCause,
	deleteRootCause,
	updateRootCause
};
