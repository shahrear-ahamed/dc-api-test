const InternalModel = require("../../model/intake/internalModel");

// Create a new internal
const createInternal = async (req, res) => {
	try {
		const newInternal = new InternalModel(req.body);
		const savedInternal = await newInternal.save();
		res.status(201).json(savedInternal);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

// Update an existing internal
const updateInternal = async (req, res) => {
	try {
		const updatedInternal = await InternalModel.findByIdAndUpdate(req.params.id, req.body, {
			new: true
		});
		if (!updatedInternal) {
			return res.status(404).json({ message: "Internal not found" });
		}
		res.status(200).json(updatedInternal);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

// Delete an internal
const deleteInternal = async (req, res) => {
	try {
		const deletedInternal = await InternalModel.findByIdAndDelete(req.params.id);
		if (!deletedInternal) {
			return res.status(404).json({ message: "Internal not found" });
		}
		res.status(200).json({ message: "Internal deleted successfully" });
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

module.exports = { createInternal, updateInternal, deleteInternal };
