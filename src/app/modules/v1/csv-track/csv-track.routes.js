const express = require("express");
const router = express.Router();
const { createCSVTrack, getCSVTracks } = require("./csv-track.controller");

router.route("/").get(getCSVTracks).post(createCSVTrack);

module.exports = router;
