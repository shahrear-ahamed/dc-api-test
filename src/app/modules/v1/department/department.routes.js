const express = require("express");
const router = express.Router();
const {
	getDepartments,
	getDepartmentById,
	createDepartment,
	updateDepartment,
	deleteDepartment
} = require("./department.controller");

// CRUD Routes
router
	.route("/")
	.get(getDepartments)
	.post(createDepartment)
	.put(updateDepartment)
	.delete(deleteDepartment);

router.route("/:id").get(getDepartmentById);

module.exports = router;
