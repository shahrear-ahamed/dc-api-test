const express = require("express");
const router = express.Router();
const {
	getAllUser,
	registerUser,
	updateUser,
	deleteUser,
	getUserById,
	login,
	forgetPassword,
	resetPassword
} = require("./auth.controller");
const authenticationMiddleware = require("@src/app/middleware/authentication.middleware");

// CRUD Routes
router
	.route("/", authenticationMiddleware)
	.get(getAllUser)
	.post(registerUser)
	.put(updateUser)
	.delete(deleteUser);

router.route("/:id", authenticationMiddleware).get(getUserById);

router.route("/login").post(login);
router.route("/forgetPassword").post(forgetPassword);
router.route("/resetPassword").post(resetPassword);

module.exports = router;
