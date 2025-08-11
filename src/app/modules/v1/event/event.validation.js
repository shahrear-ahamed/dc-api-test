const { z } = require("zod");

const createEventZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createEventZodSchema
};
