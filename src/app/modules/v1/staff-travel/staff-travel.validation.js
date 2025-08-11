const { z } = require("zod");

const createStaffTravelZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createStaffTravelZodSchema
};
