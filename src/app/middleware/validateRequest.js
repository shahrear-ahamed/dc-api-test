const ApiError = require("@src/errors/ApiError");
const { ZodError } = require("zod");

const validateRequest = (schema, options = { attachParsed: true }) => {
	return async (req, _res, next) => {
		try {
			const result = await schema.parseAsync({
				body: req.body,
				query: req.query,
				params: req.params,
				cookies: req.cookies
			});

			if (options.attachParsed) {
				// Replace req.* with parsed values
				req.body = result.body ?? req.body;
				req.query = result.query ?? req.query;
				req.params = result.params ?? req.params;
				req.cookies = result.cookies ?? req.cookies;
			}

			next();
		} catch (error) {
			if (error instanceof ZodError) {
				return next(new ApiError(400, "Validation Error", error.errors));
			}

			next(error);
		}
	};
};

module.exports = validateRequest;
