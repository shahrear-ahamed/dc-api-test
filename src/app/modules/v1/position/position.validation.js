const { z } = require("zod");

const createPositionZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createPositionZodSchema
};
