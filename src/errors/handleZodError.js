const normalizeError = require("@src/utils/normalizeError");

const handleZodError = (error) => {
	const errors = error.issues.map((issue) => ({
		path: issue?.path[issue.path.length - 1],
		message: issue?.message
	}));

	return normalizeError({
		statusCode: 400,
		message: "Zod Validation Error",
		errorMessages: errors
	});
};

module.exports = handleZodError;
