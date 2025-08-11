const express = require("express");
const router = express.Router();
const { transcribeAudio } = require("./transcribe.controller");

// CRUD Routes
router.post("/", transcribeAudio);

module.exports = router;
