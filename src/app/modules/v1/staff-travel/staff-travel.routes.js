const express = require("express");
const router = express.Router();
const {
	createTravelLog,
	getAllTravels,
	getTravelLogsByStaffId,
	getTravelLogsByParticipantId
} = require("./staff-travel.controller");

// CRUD Routes
// Create a new travel log
router.post("/", createTravelLog);
router.get("/", getAllTravels);

// Get by only participantId
router.get("/participant/:participantId", getTravelLogsByParticipantId);

// Get by only staffId
router.get("/staff/:staffId", getTravelLogsByStaffId);

module.exports = router;
