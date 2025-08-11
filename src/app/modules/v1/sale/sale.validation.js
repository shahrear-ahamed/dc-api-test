const { z } = require("zod");

const createSaleZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createSaleZodSchema
};
