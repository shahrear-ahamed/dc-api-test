const express = require("express");
const router = express.Router();
const {
	createService,
	getAllServices,
	deleteService
} = require("./non-registered-participant-provided-service.controller");

router.route("/").get(getAllServices).post(createService);

router.route("/:id").delete(deleteService);

module.exports = router;
