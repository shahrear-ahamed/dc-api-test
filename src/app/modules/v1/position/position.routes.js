const express = require("express");
const router = express.Router();
const {
	getPositions,
	getPositionById,
	createPosition,
	updatePosition,
	deletePosition
} = require("./position.controller");

// CRUD Routes
router.route("/").get(getPositions).post(createPosition).put(updatePosition).delete(deletePosition);

router.route("/:id").get(getPositionById);

module.exports = router;
