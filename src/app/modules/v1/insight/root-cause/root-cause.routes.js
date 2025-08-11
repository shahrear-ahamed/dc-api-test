const express = require("express");
const router = express.Router();
const {
	getAllRootCauses,
	createNewRootCause,
	deleteRootCause,
	updateRootCause
} = require("./root-cause.controller");

// CRUD Routes
router.route("/").get(getAllRootCauses).post(createNewRootCause);

router.route("/:id").delete(deleteRootCause).put(updateRootCause);

module.exports = router;
