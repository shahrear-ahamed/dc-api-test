const { z } = require("zod");

const createCompareZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createCompareZodSchema
};
