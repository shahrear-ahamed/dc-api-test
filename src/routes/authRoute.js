const express = require("express");
const router = express.Router();
const authController = require("../app/controller/authController");
const authenticationMiddleware = require("../app/middleware/authentication.middleware");

router
	.route("/", authenticationMiddleware)
	.get(authController.getAllUser)
	.post(authController.registerUser)
	.put(authController.updateUser)
	.delete(authController.deleteUser);

router.route("/:id", authenticationMiddleware).get(authController.getUserById);

router.route("/login").post(authController.login);
router.route("/forgetPassword").post(authController.forgetPassword);
router.route("/resetPassword").post(authController.resetPassword);

module.exports = router;
