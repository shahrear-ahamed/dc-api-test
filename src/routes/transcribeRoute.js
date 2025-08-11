const express = require("express");
const { transcribeAudio } = require("../app/controller/transcribeController.js");

const router = express.Router();

// POST /transcribe - Transcribe audio file
router.post("/", transcribeAudio);

module.exports = router;
