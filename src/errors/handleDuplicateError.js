const normalizeError = require("@src/utils/normalizeError");

const handleDuplicateError = (error) => {
	const field = Object.keys(error.keyValue || {})[0];

	return normalizeError({
		statusCode: 409,
		message: "Duplicate Key Error",
		errorMessages: [
			{
				path: field,
				message: `${field} already exists.`
			}
		]
	});
};

module.exports = handleDuplicateError;
