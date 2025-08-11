const { z } = require("zod");

const createDetailedMemberZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createDetailedMemberZodSchema
};
