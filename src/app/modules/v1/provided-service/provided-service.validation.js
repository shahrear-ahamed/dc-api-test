const { z } = require("zod");

const createProvidedServiceZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createProvidedServiceZodSchema
};
