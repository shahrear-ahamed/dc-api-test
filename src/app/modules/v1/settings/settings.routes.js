const express = require("express");
const { createProfileSettings, getProfileSettings } = require("./settings.controller");

const router = express.Router();

router.route("/").post(createProfileSettings).get(getProfileSettings);

module.exports = router;
