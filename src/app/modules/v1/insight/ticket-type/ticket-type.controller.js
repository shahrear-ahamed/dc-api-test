const TicketType = require("./ticket-type.model");

const getAllTicketType = async (req, res) => {
	const { associatedDepartment } = req.query;
	try {
		let ticketTypes;
		if (associatedDepartment) {
			// Return ticketTypes that match the department or are default
			ticketTypes = await TicketType.find({
				$or: [{ associatedDepartment }, { associatedDepartment: "default" }]
			});
		} else {
			// If no department specified, return all ticketTypes
			ticketTypes = await TicketType.find();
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

		const newTicketType = new TicketType({
			ticketType,
			createdBy,
			associatedDepartment: associatedDepartment || "default"
		});

		const savedTicketType = await newTicketType.save();
		res.status(201).json(savedTicketType);
	} catch (error) {
		res.status(500).json({ message: "Error creating ticketType", error: error.message });
		console.log(error);
	}
};

const getTicketType = async (req, res) => {
	try {
		const { id } = req.params;

		const ticketType = await TicketType.findById(id);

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

		const deletedTicketType = await TicketType.findByIdAndDelete(id);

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

		const updatedTicketType = await TicketType.findByIdAndUpdate(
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
