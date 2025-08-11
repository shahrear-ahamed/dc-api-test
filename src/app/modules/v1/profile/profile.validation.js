const { z } = require("zod");

const createProfileZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createProfileZodSchema
};
