const { sendEmail } = require("@src/utils/email");
const Project = require("../model/ProjectsModel");

const getAllProjects = async (_req, res) => {
	try {
		const sortOrder = { _id: -1 }; // Sort by _id in descending order
		const projects = await Project.find().sort(sortOrder);
		res.status(200).json(projects);
	} catch (error) {
		console.log(error);
		res.status(500).json({ message: "Error fetching projects", error: error.message });
	}
};

const getProjectById = async (req, res) => {
	try {
		const { id } = req.params;
		if (!id) {
			return res.status(400).json({ message: "Project Id required" });
		}
		const project = await Project.findById(id);
		if (!project) return res.status(404).json({ message: "No project found" });
		res.status(200).json(project);
		console.log("Project fetched successfully for id", id);
	} catch (err) {
		res.status(500).json({ message: "Error fetching Project data", error: err.message });
	}
};

const createNewProject = async (req, res) => {
	try {
		// Validate required fields
		const requiredFields = [
			"projectName",
			"description",
			"status",
			"startDate",
			"endDate",
			"departments",
			"approvalStatus",
			"budget"
		];
		const missingFields = requiredFields.filter((field) => req.body[field] === undefined);

		console.log("Missing fields", missingFields);

		if (missingFields.length > 0) {
			return res.status(400).json({
				message: "Missing required fields",
				missingFields
			});
		}

		// Transform stakeholders data
		if (req.body.stakeHolders) {
			req.body.stakeHolders = req.body.stakeHolders.map((stakeholder) => ({
				userId: stakeholder._id,
				name: stakeholder.name,
				email: stakeholder.email,
				department: stakeholder.department,
				role: stakeholder.role,
				position: stakeholder.position
			}));
		}

		// Validate status enum
		const validStatuses = ["Not Started", "In Planning", "In Progress", "Completed", "Pushed Back"];
		if (!validStatuses.includes(req.body.status)) {
			return res.status(400).json({
				message: "Invalid status value",
				validStatuses
			});
		}

		// Validate dates
		const startDate = new Date(req.body.startDate);
		const endDate = new Date(req.body.endDate);

		if (Number.isNaN(startDate.getTime() || endDate.getTime())) {
			return res.status(400).json({
				message: "Invalid date format"
			});
		}

		const project = await Project.create(req.body);
		res.status(201).json(project);
	} catch (error) {
		res.status(500).json({ message: "Error creating project", error: error.message });
		console.log(error);
	}
};

const updateProject = async (req, res) => {
	try {
		const { id } = req.params;
		const { updateType } = req.body;

		if (!updateType) {
			return res.status(400).json({ message: "Update Type required" });
		}

		const project = await Project.findById(id);
		if (!project) {
			return res.status(404).json({ message: "Project not found" });
		}

		if (updateType === "editProject") {
			const requiredFields = [
				"projectName",
				"description",
				"status",
				"startDate",
				"endDate",
				"departments",
				"approvalStatus",
				"budget"
			];
			const missingFields = requiredFields.filter((field) => req.body[field] === undefined);

			console.log(missingFields);

			if (missingFields.length > 0) {
				return res.status(400).json({
					message: "Missing required fields",
					missingFields
				});
			}

			if (req.body.stakeHolders) {
				req.body.stakeHolders = req.body.stakeHolders.map((stakeholder) => ({
					userId: stakeholder._id,
					name: stakeholder.name,
					email: stakeholder.email,
					department: stakeholder.department,
					role: stakeholder.role,
					position: stakeholder.position
				}));
			}

			const validStatuses = [
				"Not Started",
				"In Planning",
				"In Progress",
				"Completed",
				"Pushed Back"
			];
			if (!validStatuses.includes(req.body.status)) {
				return res.status(400).json({
					message: "Invalid status value",
					validStatuses
				});
			}

			const startDate = new Date(req.body.startDate);
			const endDate = new Date(req.body.endDate);

			if (Number.isNaN(startDate.getTime() || endDate.getTime())) {
				return res.status(400).json({
					message: "Invalid date format"
				});
			}

			if (startDate > endDate) {
				return res.status(400).json({
					message: "Start date cannot be later than end date"
				});
			}

			project.projectName = req.body.projectName;
			project.description = req.body.description;
			project.status = req.body.status;
			project.startDate = req.body.startDate;
			project.endDate = req.body.endDate;
			project.departments = req.body.departments;
			project.approvalStatus = req.body.approvalStatus;
			project.budget = req.body.budget;
			project.stakeHolders = req.body.stakeHolders;
			project.completionPercentage = req.body.completionPercentage || 0;
			project.steps = req.body.steps || project.steps;

			const updatedProject = await project.save();
			return res.status(200).json({
				message: "Project updated successfully",
				project: updatedProject
			});
		} else if (updateType === "addStep") {
			const { description, startDate, deadline, selectedUsersList } = req.body;
			if (new Date(startDate) > new Date(deadline)) {
				return res.status(400).json({ message: "Deadline cannot be before the start date" });
			}
			const newStep = {
				description,
				startDate: new Date(startDate),
				deadline: [new Date(deadline)],
				peopleInvolved: selectedUsersList.map((user) => ({
					userId: user._id,
					name: user.name,
					email: user.email,
					department: user.department,
					role: user.role,
					position: user.position
				}))
			};

			project.steps.push(newStep);
			// Calculate completion percentage
			const totalSteps = project.steps.length;
			const completedSteps = project.steps.filter((step) => step.completeStatus === true).length;
			project.completionPercentage = Math.round((completedSteps / totalSteps) * 100);

			const updatedProject = await project.save();

			// Send notification emails to the involved users
			await sendEmailsToInvolvedUsers(project, newStep);
			return res.status(200).json(updatedProject);
		} else if (updateType === "completeStep") {
			const { stepId, timeInvested } = req.body;
			const step = project.steps.find((step) => step._id === stepId);
			if (!step) {
				return res.status(404).json({ message: "Step not found" });
			}

			// Update the step
			step.completeStatus = true;
			step.timeInvested = timeInvested;

			// Calculate completion percentage
			const totalSteps = project.steps.length;
			const completedSteps = project.steps.filter((step) => step.completeStatus === true).length;
			project.completionPercentage = Math.round((completedSteps / totalSteps) * 100);

			// Save the project with the updated step and completion percentage
			const updatedProject = await project.save();

			// Respond with the updated project
			return res.status(200).json(updatedProject);
		} else if (updateType === "pushDeadline") {
			const { stepId, deadline } = req.body;
			const newDeadline = new Date(deadline);
			const step = project.steps.find((step) => step._id === stepId);

			if (!step) {
				return res.status(404).json({ message: "Step not found" });
			}
			step.deadline.push(newDeadline);
			const updatedProject = await project.save();
			return res.status(200).json(updatedProject);
		}

		return res.status(400).json({ message: "Invalid update type" });
	} catch (error) {
		console.error(error);
		res.status(500).json({ message: "Error updating project", error: error.message });
	}
};

const deleteProject = async (req, res) => {
	try {
		const { id } = req.params;
		if (!id) {
			return res.status(400).json({ message: "Project Id required" });
		}

		const project = await Project.findById(id);
		if (!project) {
			return res.status(404).json({ message: "Project not found" });
		}

		const result = await project.deleteOne({ _id: id });
		res.status(200).json({ message: "Project deleted successfully", result });
	} catch (error) {
		res.status(500).json({ message: "Error deleting project", error: error.message });
	}
};

const sendEmailsToInvolvedUsers = async (project, newStep) => {
	const emailPromises = newStep.peopleInvolved.map((person) => {
		const mailOptions = {
			from: `"DecentCare Portal" <${process.env.GMAIL_USER_ACCOUNT}>`,
			to: person.email,
			subject: `You're Added to a Project: ${project.projectName}`,
			html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
                <h2 style="text-align: center; color: #4CAF50;">You're Added to a New Project</h2>
                <p>Hello <strong>${person.name}</strong>,</p>
                <p>You've been added to the project <strong>${
									project.projectName
								}</strong> with the following details:</p>
                <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>Description</strong></td>
                        <td style="padding: 8px; border: 1px solid #ddd;">${
													newStep.description
												}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>Start Date</strong></td>
                        <td style="padding: 8px; border: 1px solid #ddd;">${newStep.startDate.toDateString()}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px; border: 1px solid #ddd;"><strong>Deadline</strong></td>
                        <td style="padding: 8px; border: 1px solid #ddd;">${newStep.deadline[0].toDateString()}</td>
                    </tr>
                </table>
                <p>You can view the project details and updates by visiting the link below:</p>
                <p style="text-align: center;">
                    <a href="https://www.decentcareportal.com.au/project/${project._id}" 
                        style="display: inline-block; padding: 10px 20px; color: white; background-color: #4CAF50; text-decoration: none; border-radius: 4px;">
                        View Project
                    </a>
                </p>
                <p>Best regards,<br>The DecentCare Portal Team</p>
            </div>
            `
		};
		console.log("Sending email to", person.email);
		return sendEmail(mailOptions);
	});

	await Promise.all(emailPromises);
};

module.exports = {
	getAllProjects,
	getProjectById,
	createNewProject,
	updateProject,
	deleteProject
};
