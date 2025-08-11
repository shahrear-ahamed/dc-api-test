const { z } = require("zod");

const createDepartmentZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createDepartmentZodSchema
};
