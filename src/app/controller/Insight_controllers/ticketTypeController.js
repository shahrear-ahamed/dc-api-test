const TicketTypesModel = require("../../model/Insights/ticketTypesModel");

const getAllTicketType = async (req, res) => {
	const { associatedDepartment } = req.query;
	try {
		let ticketTypes;
		if (associatedDepartment) {
			// Return ticketTypes that match the department or are default
			ticketTypes = await TicketTypesModel.find({
				$or: [{ associatedDepartment }, { associatedDepartment: "default" }]
			});
		} else {
			// If no department specified, return all ticketTypes
			ticketTypes = await TicketTypesModel.find();
		}
		res.status(200).json(ticketTypes);
	} catch (error) {
		res.status(500).json({ message: "Error fetching categories", error: error.message });
	}
};

const createNewTicketType = async (req, res) => {
	try {
		const { ticketType, createdBy, associatedDepartment } = req.body;

		// Validate required fields
		if (!ticketType || !createdBy) {
			return res.status(400).json({ message: "TicketType name and creator are required" });
		}

		const newTicketTypesModel = new TicketTypesModel({
			ticketType,
			createdBy,
			associatedDepartment: associatedDepartment || "default"
		});

		const savedTicketType = await newTicketTypesModel.save();
		res.status(201).json(savedTicketType);
	} catch (error) {
		res.status(500).json({ message: "Error creating ticketType", error: error.message });
		console.log(error);
	}
};

const getTicketType = async (req, res) => {
	try {
		const { id } = req.params;

		const ticketType = await TicketTypesModel.findById(id);

		if (!ticketType) {
			return res.status(404).json({ message: "TicketType not found" });
		}

		res.status(200).json({ ticketType });
	} catch (error) {
		res.status(500).json({ message: "Error retrieving ticketType", error: error.message });
	}
};

const deleteTicketType = async (req, res) => {
	try {
		const { id } = req.params;

		const deletedTicketType = await TicketTypesModel.findByIdAndDelete(id);

		if (!deletedTicketType) {
			return res.status(404).json({ message: "TicketType not found" });
		}

		res.status(200).json({ message: "TicketType deleted successfully", deletedTicketType });
	} catch (error) {
		res.status(500).json({ message: "Error deleting ticketType", error: error.message });
	}
};

const updateTicketType = async (req, res) => {
	try {
		const { id } = req.params;
		const updates = req.body;

		const updatedTicketType = await TicketTypesModel.findByIdAndUpdate(
			id,
			{ $set: updates },
			{ new: true, runValidators: true }
		);

		if (!updatedTicketType) {
			return res.status(404).json({ message: "TicketType not found" });
		}

		res.status(200).json(updatedTicketType);
	} catch (error) {
		res.status(500).json({ message: "Error updating ticketType", error: error.message });
	}
};

module.exports = {
	getAllTicketType,
	createNewTicketType,
	getTicketType,
	deleteTicketType,
	updateTicketType
};
