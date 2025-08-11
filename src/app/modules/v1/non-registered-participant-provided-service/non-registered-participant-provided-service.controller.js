const NonRegisteredParticipantProvidedService = require("./non-registered-participant-provided-service.model");

// Create a new service
const createService = async (req, res) => {
	try {
		const newService = new NonRegisteredParticipantProvidedService(req.body);
		const savedService = await newService.save();
		res.status(201).json(savedService);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

// Get all services
const getAllServices = async (_req, res) => {
	try {
		const services = await NonRegisteredParticipantProvidedService.find();
		res.status(200).json(services);
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

// Delete a service by ID
const deleteService = async (req, res) => {
	try {
		const { id } = req.params;
		const deletedService = await NonRegisteredParticipantProvidedService.findByIdAndDelete(id);
		if (!deletedService) {
			return res.status(404).json({ message: "Service not found" });
		}
		res.status(200).json({ message: "Service deleted successfully" });
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

module.exports = { createService, getAllServices, deleteService };
