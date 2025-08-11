const { z } = require("zod");

const createCsvTrackZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createCsvTrackZodSchema
};
