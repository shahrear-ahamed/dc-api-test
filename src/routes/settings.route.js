const express = require("express");
const {
	getProfileSettings,
	createProfileSettings
} = require("../app/controller/settings.controller");
const router = express.Router();

router.route("/").post(createProfileSettings).get(getProfileSettings);

module.exports = router;
