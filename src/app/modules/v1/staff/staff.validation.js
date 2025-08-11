const { z } = require("zod");

const createStaffZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createStaffZodSchema
};
