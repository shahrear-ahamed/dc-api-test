const express = require("express");
const router = express.Router();
const positionController = require("../app/controller/positionController");

router
	.route("/")
	.get(positionController.getPositions)
	.post(positionController.createPosition)
	.put(positionController.updatePosition)
	.delete(positionController.deletePosition);

router.route("/:id").get(positionController.getPositionById);

module.exports = router;
