const express = require("express");
const router = express.Router();
const { sendSMS } = require("./notification.controller");

// CRUD Routes
router.get("/", sendSMS);

module.exports = router;
