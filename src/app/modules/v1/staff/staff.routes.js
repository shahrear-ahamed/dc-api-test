const express = require("express");
const router = express.Router();
const {
	getAllStaff,
	createStaff,
	staffLogin,
	forgetPassword,
	resetPassword,
	getStaffById,
	updateStaff,
	passwordExists,
	setStaffPassword,
	createTravelLog
} = require("./staff.controller");
const authenticationMiddleware = require("@src/app/middleware/authentication.middleware");

// CRUD Routes
router.route("/", authenticationMiddleware).get(getAllStaff).post(createStaff);

router.route("/login").post(staffLogin);
router.route("/forgetPassword").post(forgetPassword);
router.route("/resetPassword").post(resetPassword);

router.route("/:id", authenticationMiddleware).get(getStaffById).put(updateStaff);

router.get("/:id/password/check", authenticationMiddleware, passwordExists);
router.post("/:id/password", authenticationMiddleware, setStaffPassword);
router.post("/travelLogs", createTravelLog);

module.exports = router;
