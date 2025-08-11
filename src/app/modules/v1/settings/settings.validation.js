const { z } = require("zod");

const createSettingsZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createSettingsZodSchema
};
