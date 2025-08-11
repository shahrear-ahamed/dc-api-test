const { z } = require("zod");

const createParticipantProfileZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createParticipantProfileZodSchema
};
