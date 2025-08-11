const express = require("express");
const router = express.Router();
const staffController = require("../app/controller/staffController");
const authenticationMiddleware = require("../app/middleware/authentication.middleware");

router
	.route("/", authenticationMiddleware)
	.get(staffController.getAllStaff)
	.post(staffController.createStaff);

router.route("/login").post(staffController.staffLogin);
router.route("/forgetPassword").post(staffController.forgetPassword);
router.route("/resetPassword").post(staffController.resetPassword);

router
	.route("/:id", authenticationMiddleware)
	.get(staffController.getStaffById)
	.put(staffController.updateStaff);

router.get("/:id/password/check", authenticationMiddleware, staffController.passwordExists);
router.post("/:id/password", authenticationMiddleware, staffController.setStaffPassword);
router.post("/travelLogs", staffController.createTravelLog);

module.exports = router;
