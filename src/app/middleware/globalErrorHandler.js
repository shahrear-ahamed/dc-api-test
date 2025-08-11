const { ZodError } = require("zod");
const mongoose = require("mongoose");
const handleZodError = require("@src/errors/handleZodError");
const handleMongooseValidationError = require("@src/errors/handleMongooseValidationError");
const handleMongooseCastError = require("@src/errors/handleMongooseCastError");
const handleDuplicateError = require("@src/errors/handleDuplicateError");
const ApiError = require("@src/errors/ApiError");
const sendResponse = require("@src/shared/sendResponse");
const config = require("@src/config");

const globalErrorHandler = (err, req, res, _next) => {
	let statusCode = 500;
	let message = "Something went wrong!";
	let errorMessages = [];

	if (err instanceof ZodError) {
		const simplified = handleZodError(err);

		statusCode = simplified.statusCode;
		message = simplified.message;
		errorMessages = simplified.errorMessages;
	} else if (err instanceof mongoose.Error.ValidationError) {
		const simplified = handleMongooseValidationError(err);

		statusCode = simplified.statusCode;
		message = simplified.message;
		errorMessages = simplified.errorMessages;
	} else if (err instanceof mongoose.Error.CastError) {
		const simplified = handleMongooseCastError(err);

		statusCode = simplified.statusCode;
		message = simplified.message;
		errorMessages = simplified.errorMessages;
	} else if (err?.code === 11000) {
		const simplified = handleDuplicateError(err);

		statusCode = simplified.statusCode;
		message = simplified.message;
		errorMessages = simplified.errorMessages;
	} else if (err instanceof ApiError) {
		statusCode = err.statusCode;
		message = err.message;
		errorMessages = err.message ? [{ path: "", message: err.message }] : [];
	} else if (err instanceof Error) {
		message = err.message;
		errorMessages = err.message ? [{ path: "", message: err.message }] : [];
	} else {
		statusCode = err.statusCode || 500;
		message = err.message || "Something went wrong!";
		errorMessages = [{ path: req.originalUrl, message }];
	}

	return sendResponse(res, {
		statusCode,
		success: false,
		message,
		errorMessages,
		stack: config.env === "production" ? undefined : err.stack
	});
};

module.exports = globalErrorHandler;
