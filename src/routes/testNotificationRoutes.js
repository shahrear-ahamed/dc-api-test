const express = require("express");
const testNotificationController = require("../app/controller/testNotificationController");

const router = express.Router();

// POST route to send SMS
router.post("/", testNotificationController.sendSMS);

module.exports = router;
