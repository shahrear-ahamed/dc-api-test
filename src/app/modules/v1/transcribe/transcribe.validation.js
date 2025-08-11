const { z } = require("zod");

const createTranscribeZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createTranscribeZodSchema
};
