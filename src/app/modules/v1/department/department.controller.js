const hasRequiredAccess = require("@src/utils/userPermission");
const Department = require("./department.model");
const catchAsync = require("@src/shared/catchAsync");

// Get all departments
const getDepartments = catchAsync(async (req, res) => {
	try {
		const { userId } = req.query;

		const { hasPermission, permissionLevel } = await hasRequiredAccess(userId, "Intake Department");

		if (permissionLevel !== "Global Admin") {
			return res.status(403).send({
				message: "You do not have permission to create a participant"
			});
		}

		if (!hasPermission) {
			return res.status(403).send({
				message: "You do not have permission to create a participant"
			});
		}
		const departments = await Department.find();
		res.status(200).json(departments);
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
});

// Get a single department by ID
const getDepartmentById = catchAsync(async (req, res) => {
	try {
		const department = await Department.findById(req.params.id);
		if (!department) return res.status(404).json({ message: "Department not found" });
		res.status(200).json(department);
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
});

// Create a new department
const createDepartment = catchAsync(async (req, res) => {
	const department = new Department({
		departmentName: req.body.departmentName
	});

	try {
		const { userId } = req.body;
		const { permissionLevel } = await hasRequiredAccess(userId, "Intake Department");
		if (permissionLevel !== "Global Admin") {
			return res.status(403).send({
				message: "You do not have permission to create a participant"
			});
		}

		const newDepartment = await department.save();
		res.status(201).json(newDepartment);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
});

// Update a department by ID
const updateDepartment = catchAsync(async (req, res) => {
	try {
		const { userId } = req.body;
		const { permissionLevel } = await hasRequiredAccess(userId, "Intake Department");
		if (permissionLevel !== "Global Admin") {
			return res.status(403).send({
				message: "You do not have permission to create a participant"
			});
		}

		const department = await Department.findById(req.params.id);
		if (!department) return res.status(404).json({ message: "Department not found" });

		department.name = req.body.name || department.name;

		const updatedDepartment = await department.save();
		res.status(200).json(updatedDepartment);
	} catch (error) {
		res.status(400).json({ message: error.message });
	}
});

// Delete a department by ID
const deleteDepartment = catchAsync(async (req, res) => {
	try {
		const { userId } = req.body;
		const { permissionLevel } = await hasRequiredAccess(userId, "Intake Department");
		if (permissionLevel !== "Global Admin") {
			return res.status(403).send({
				message: "You do not have permission to create a participant"
			});
		}

		const department = await Department.findById(req.params.id);
		if (!department) return res.status(404).json({ message: "Department not found" });

		await department.remove();
		res.status(200).json({ message: "Department deleted" });
	} catch (error) {
		res.status(500).json({ message: error.message });
	}
});

module.exports = {
	getDepartments,
	getDepartmentById,
	createDepartment,
	updateDepartment,
	deleteDepartment
};
