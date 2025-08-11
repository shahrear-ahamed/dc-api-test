const express = require("express");
const router = express.Router();
const eventController = require("../app/controller/eventController");

router.route("/").get(eventController.getAllEvents).post(eventController.createEvent);

router.route("/:id").get(eventController.getEventById).put(eventController.updateEvent);

module.exports = router;
