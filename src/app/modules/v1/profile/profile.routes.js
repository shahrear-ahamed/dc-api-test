const express = require("express");
const { createProfile, getAllProfiles, getProfileById } = require("./profile.controller");
const router = express.Router();

// add a profile controller
router.post("/create", createProfile);
router.get("/", getAllProfiles);
router.get("/:id", getProfileById);

module.exports = router;
