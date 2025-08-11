const sendResponse = (res, data) => {
	const responseData = {
		statusCode: data.statusCode,
		success: data.success,
		message: data.message || undefined,
		meta: data.meta || undefined,
		data: data.data || undefined,
		token: data.token || undefined,
		errorMessages: data.errorMessages || undefined,
		stack: data.stack || undefined
	};

	res.status(data.statusCode).json(responseData);
};

module.exports = sendResponse;
