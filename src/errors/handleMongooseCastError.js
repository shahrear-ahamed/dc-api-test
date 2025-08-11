const normalizeError = require("@src/utils/normalizeError");

const handleMongooseCastError = (error) => {
	return normalizeError({
		statusCode: 400,
		message: "Mongoose Cast Error",
		errorMessages: [
			{
				path: error.path,
				message: `Invalid value for ${error.path}`
			}
		]
	});
};

module.exports = handleMongooseCastError;
