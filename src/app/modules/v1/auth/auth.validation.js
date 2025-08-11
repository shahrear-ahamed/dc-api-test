const { z } = require("zod");

const createAuthZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createAuthZodSchema
};
