const jwt = require("jsonwebtoken");

const verifyAccessToken = (token) => {
	const secret = process.env.SECRET_KEY;

	try {
		const decoded = jwt.verify(token, secret);
		return decoded;
	} catch (error) {
		return error;
	}
};

module.exports = verifyAccessToken;
