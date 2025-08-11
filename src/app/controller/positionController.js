const Position = require("../model/Positions");
const hasRequiredAccess = require("../../utils/userPermission");

// Get all positions
const getPositions = async (req, res) => {
	try {
		const userId = req.user._id;
		const { permissionLevel } = await hasRequiredAccess(userId, "Intake Department");
		if (permissionLevel !== "Global Admin") {
			return res.status(403).send({
				message: "You do not have permission to create a participant"
			});
		}

		const positions = await Position.find();
		res.status(200).json(positions);
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

// Get a single position by ID
const getPositionById = async (req, res) => {
	try {
		const { userId } = req.query;
		const { permissionLevel } = await hasRequiredAccess(userId, "Intake Department");
		if (permissionLevel !== "Global Admin") {
			return res.status(403).send({
				message: "You do not have permission to create a participant"
			});
		}

		const position = await Position.findById(req.params.id);
		if (!position) return res.status(404).json({ message: "Position not found" });
		res.status(200).json(position);
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

// Create a new position
const createPosition = async (req, res) => {
	const { userId } = req.body;
	const { permissionLevel } = await hasRequiredAccess(userId, "Intake Department");
	if (permissionLevel !== "Global Admin") {
		return res.status(403).send({ message: "You do not have permission to create a participant" });
	}

	const position = new Position({
		positionName: req.body.positionName
	});

	try {
		const newPosition = await position.save();
		res.status(201).json(newPosition);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

// Update a position by ID
const updatePosition = async (req, res) => {
	try {
		const { userId } = req.body;
		const { permissionLevel } = await hasRequiredAccess(userId, "Intake Department");
		if (permissionLevel !== "Global Admin") {
			return res.status(403).send({
				message: "You do not have permission to create a participant"
			});
		}

		const position = await Position.findById(req.params.id);
		if (!position) return res.status(404).json({ message: "Position not found" });

		position.name = req.body.name || position.name;

		const updatedPosition = await position.save();
		res.status(200).json(updatedPosition);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

// Delete a position by ID
const deletePosition = async (req, res) => {
	try {
		const { userId } = req.body;
		const { permissionLevel } = await hasRequiredAccess(userId, "Intake Department");
		if (permissionLevel !== "Global Admin") {
			return res.status(403).send({
				message: "You do not have permission to create a participant"
			});
		}

		const position = await Position.findById(req.params.id);
		if (!position) return res.status(404).json({ message: "Position not found" });

		await position.remove();
		res.status(200).json({ message: "Position deleted" });
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

module.exports = {
	getPositions,
	getPositionById,
	createPosition,
	updatePosition,
	deletePosition
};
