const RefereeModel = require("../../model/intake/refereeModel");

const getReferee = async (req, res) => {
	try {
		const { department } = req.query;
		console.log(department);
		let referees;
		if (department === "intake") {
			referees = await RefereeModel.find(); // Return all referees if department is "intake"
		} else {
			referees = await RefereeModel.find({ department }); // Filter by department
		}

		res.status(200).json(referees);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

// Create a new referee
const createReferee = async (req, res) => {
	const { name, email, phone, organisation, userPosition } = req.body;
	if (!name || !email || !phone || !organisation || !userPosition) {
		return res.status(400).json({
			message: "Name, email, phone, organisation, UserPosition are required"
		});
	}
	try {
		const { email } = req.body;
		const existingReferee = await RefereeModel.findOne({ email });
		if (existingReferee) {
			return res.status(400).json({ message: "This email already exists" });
		}
		const newReferee = new RefereeModel(req.body);
		const savedReferee = await newReferee.save();
		res.status(201).json(savedReferee);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

// Update an existing referee
const updateReferee = async (req, res) => {
	try {
		const updatedReferee = await RefereeModel.findByIdAndUpdate(req.params.id, req.body, {
			new: true
		});
		if (!updatedReferee) {
			return res.status(404).json({ message: "Referee not found" });
		}
		res.status(200).json(updatedReferee);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

// Delete an referee
const deleteReferee = async (req, res) => {
	try {
		const deletedReferee = await RefereeModel.findByIdAndDelete(req.params.id);
		if (!deletedReferee) {
			return res.status(404).json({ message: "Referee not found" });
		}
		res.status(200).json({ message: "Referee deleted successfully" });
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

module.exports = {
	createReferee,
	updateReferee,
	deleteReferee,
	getReferee
};
