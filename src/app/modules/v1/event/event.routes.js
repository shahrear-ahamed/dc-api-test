const express = require("express");
const router = express.Router();
const { getAllEvents, createEvent, getEventById, updateEvent } = require("./event.controller");

// CRUD Routes
router.route("/").get(getAllEvents).post(createEvent);

router.route("/:id").get(getEventById).put(updateEvent);

module.exports = router;
