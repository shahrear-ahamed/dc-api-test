const { z } = require("zod");

const createAiChatZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createAiChatZodSchema
};
