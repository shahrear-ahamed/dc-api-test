const StaffModel = require("../../model/intake/staffModel");

// Create a new staff
const createStaff = async (req, res) => {
	try {
		const newStaff = new StaffModel(req.body);
		const savedStaff = await newStaff.save();
		res.status(201).json(savedStaff);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

// Update an existing staff
const updateStaff = async (req, res) => {
	try {
		const updatedStaff = await StaffModel.findByIdAndUpdate(req.params.id, req.body, { new: true });
		if (!updatedStaff) {
			return res.status(404).json({ message: "Staff not found" });
		}
		res.status(200).json(updatedStaff);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

// Delete an staff
const deleteStaff = async (req, res) => {
	try {
		const deletedStaff = await StaffModel.findByIdAndDelete(req.params.id);
		if (!deletedStaff) {
			return res.status(404).json({ message: "Staff not found" });
		}
		res.status(200).json({ message: "Staff deleted successfully" });
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

module.exports = { createStaff, updateStaff, deleteStaff };
