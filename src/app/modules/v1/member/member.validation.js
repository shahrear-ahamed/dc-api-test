const { z } = require("zod");

const createMemberZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createMemberZodSchema
};
