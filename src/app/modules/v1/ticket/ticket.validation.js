const { z } = require("zod");

const createTicketZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

const updateTicketZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createTicketZodSchema,
	updateTicketZodSchema
};
