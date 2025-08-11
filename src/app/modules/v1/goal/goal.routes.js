const express = require("express");
const router = express.Router();
const { generateActionSteps } = require("./goal.controller");

// CRUD Routes
router.post("/action-steps", generateActionSteps);

module.exports = router;
