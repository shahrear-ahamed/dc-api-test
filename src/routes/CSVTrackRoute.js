const express = require("express");
const router = express.Router();

const csvTrackController = require("../app/controller/CSVTrackController");

router.route("/").get(csvTrackController.getCSVTracks).post(csvTrackController.createCSVTrack);

module.exports = router;
