const express = require("express");
const { generateActionSteps } = require("../app/controller/goalsController");

const router = express.Router();

router.post("/action-steps", generateActionSteps);

module.exports = router;
