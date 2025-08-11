const express = require("express");
const router = express.Router();
const {
	getAllProjects,
	getProjectById,
	createNewProject,
	updateProject,
	deleteProject
} = require("./project.controller");

// CRUD Routes
router.route("/").get(getAllProjects).post(createNewProject);

router.route("/:id").get(getProjectById).put(updateProject).delete(deleteProject);

module.exports = router;
