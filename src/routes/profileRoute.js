const express = require("express");
const router = express.Router();
const ProfileController = require("../app/controller/ProfileController");

// add a profile controller
router.post("/create", ProfileController.createProfile);
router.get("/", ProfileController.getAllProfiles);
router.get("/:id", ProfileController.getProfileById);

module.exports = router;
