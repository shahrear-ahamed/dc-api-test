const express = require("express");
const StaffTravelController = require("../app/controller/staffTravelController");

const router = express.Router();

// Create a new travel log
router.post("/", StaffTravelController.createTravelLog);
router.get("/", StaffTravelController.getAllTravels);

// Get by only participantId
router.get("/participant/:participantId", StaffTravelController.getTravelLogsByParticipantId);

// Get by only staffId
router.get("/staff/:staffId", StaffTravelController.getTravelLogsByStaffId);

module.exports = router;
