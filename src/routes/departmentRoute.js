const express = require("express");
const router = express.Router();
const departmentController = require("../app/controller/departmentController");

router
	.route("/")
	.get(departmentController.getDepartments)
	.post(departmentController.createDepartment)
	.put(departmentController.updateDepartment)
	.delete(departmentController.deleteDepartment);

router.route("/:id").get(departmentController.getDepartmentById);

module.exports = router;
