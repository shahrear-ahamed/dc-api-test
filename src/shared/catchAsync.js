const catchAsync = (fn) => async (req, res, next) => {
	try {
		await fn(req, res, next);
	} catch (error) {
		// next middleware
		next(error);
	}
};

module.exports = catchAsync;
