const express = require("express");
const router = express.Router();
const projectController = require("../app/controller/projectController");

router.route("/").get(projectController.getAllProjects).post(projectController.createNewProject);

router
	.route("/:id")
	.get(projectController.getProjectById)
	.put(projectController.updateProject)
	.delete(projectController.deleteProject);

module.exports = router;
