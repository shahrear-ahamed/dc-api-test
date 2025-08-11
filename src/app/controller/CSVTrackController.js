const CSVTrack = require("../model/CSVTrack");

// Create a new CSVTrack
const createCSVTrack = async (req, res) => {
	try {
		const newCSVTrack = new CSVTrack(req.body);
		const savedCSVTrack = await newCSVTrack.save();
		res.status(201).json(savedCSVTrack);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
};

// Get all CSVTracks
const getCSVTracks = async (_req, res) => {
	try {
		const csvTracks = await CSVTrack.find();
		res.status(200).json(csvTracks);
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
};

module.exports = { createCSVTrack, getCSVTracks };
