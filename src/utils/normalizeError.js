const normalizeError = ({
	statusCode = 500,
	message = "Something went wrong",
	errorMessages = []
}) => {
	return {
		statusCode,
		message,
		errorMessages
	};
};

module.exports = normalizeError;
