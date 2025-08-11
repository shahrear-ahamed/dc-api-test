const express = require("express");
const router = express.Router();
const {
	getAllMembers,
	createNewMember,
	deleteMember,
	getMember,
	updateMember
} = require("./member.controller");

// CRUD Routes
router.route("/").get(getAllMembers).post(createNewMember).put(updateMember).delete(deleteMember);

router.route("/:id").get(getMember);

module.exports = router;
