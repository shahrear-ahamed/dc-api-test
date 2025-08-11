const { z } = require("zod");

const createNonRegisteredParticipantProvidedServiceZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createNonRegisteredParticipantProvidedServiceZodSchema
};
