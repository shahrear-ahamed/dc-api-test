const verifyAccessToken = require("@src/utils/verifyAccessToken");
const User = require("../modules/v1/auth/auth.model");

const authenticationMiddleware = async (req, res, next) => {
	try {
		const fullToken = req.headers?.authorization;
		const token = fullToken?.split(" ")[1];

		// If token not provided then throw error
		if (!token) {
			return res.status(401).json({
				status: "fail",
				message: "Access token is missing. Please log in."
			});
		}

		// Check token validation
		const decoded = verifyAccessToken(token);

		if (!decoded) {
			return res.status(401).json({
				status: "fail",
				message: "Invalid access token. Please re-authenticate."
			});
		}

		const user = await User.findById(decoded._id);

		// Check user has or not
		if (!user) {
			return res.status(401).json({
				status: "fail",
				message: "Session expired. Please log in again."
			});
		}

		req.user = decoded;

		// Next process
		return next();
	} catch (_error) {
		return res.status(400).json({ message: "Bad request" });
	}
};

module.exports = authenticationMiddleware;
