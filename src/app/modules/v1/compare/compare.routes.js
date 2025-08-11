const express = require("express");
const router = express.Router();
const { compareProvidedTravel } = require("./compare.controller");

router.route("/").get(compareProvidedTravel);

module.exports = router;
