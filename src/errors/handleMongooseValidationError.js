const normalizeError = require("@src/utils/normalizeError");

const handleMongooseValidationError = (error) => {
	const errors = Object.values(error.errors).map((err) => ({
		path: err.path,
		message: err.message
	}));

	return normalizeError({
		statusCode: 400,
		message: "Mongoose Validation Error",
		errorMessages: errors
	});
};

module.exports = handleMongooseValidationError;
