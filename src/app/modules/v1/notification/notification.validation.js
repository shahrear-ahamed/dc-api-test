const { z } = require("zod");

const createNotificationZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createNotificationZodSchema
};
