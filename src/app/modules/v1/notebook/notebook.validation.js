const { z } = require("zod");

const createNotebookZodSchema = z.object({
	body: z.object({
		// define fields here
	})
});

module.exports = {
	createNotebookZodSchema
};
