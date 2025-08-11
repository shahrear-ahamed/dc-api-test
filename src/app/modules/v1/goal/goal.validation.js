const { z } = require("zod");

const createGoalZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createGoalZodSchema
};
