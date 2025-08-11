const express = require("express");
const cors = require("cors");
const path = require("path");
const { StatusCodes } = require("http-status-codes");

const sendResponse = require("./shared/sendResponse");
const router = require("./app/routes");
const authenticationMiddleware = require("./app/middleware/authentication.middleware");
const globalErrorHandler = require("./app/middleware/globalErrorHandler");
const config = require("./config");

const app = express();

// Static Files
app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));

// Body Parsers
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// CORS Configuration
app.use(
	cors({
		origin: config.allowedOrigins || [],
		methods: ["GET", "POST", "PUT", "DELETE"],
		credentials: true
	})
);

// Main API Routes
app.use("/api", router);

// Sample Protected Route (optional)
app.get("/", authenticationMiddleware, async (_req, res) => {
	sendResponse(res, {
		statusCode: StatusCodes.UNAUTHORIZED,
		success: false,
		message: "User must be logged in"
	});
});

// Catch-All for Undefined Routes
app.all("*", (req, _res, next) => {
	const error = new Error(`Route ${req.originalUrl} not found`);
	error.statusCode = StatusCodes.NOT_FOUND;
	next(error); // Let globalErrorHandler handle this
});

// Global Error Handler (last)
app.use(globalErrorHandler);

module.exports = app;
