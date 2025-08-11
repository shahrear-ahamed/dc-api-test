const { z } = require("zod");

const createProjectZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createProjectZodSchema
};
