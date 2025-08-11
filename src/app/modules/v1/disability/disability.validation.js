const { z } = require("zod");

const createDisabilityZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createDisabilityZodSchema
};
