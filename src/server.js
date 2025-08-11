require("module-alias/register");
require("./config");
const mongoose = require("mongoose");
const config = require("./config");
const log = require("./utils/log");
const app = require("./app");
const connectDatabase = require("./config/DatabaseConfig");

const { port, dbUrl, isDevelopment } = config;

let server;
let isShuttingDown = false;

// --- Graceful shutdown ---
async function shutdown(code = 0, signal = "UNKNOWN") {
	if (isShuttingDown) return;
	isShuttingDown = true;

	log.info(`🔌 Received ${signal}, initiating graceful shutdown...`);
	const shutdownTasks = [];

	if (server) {
		shutdownTasks.push(
			new Promise((resolve) => {
				server.close(() => {
					log.info("✅ HTTP server closed");
					resolve();
				});
			})
		);
	}

	if (mongoose.connection.readyState === 1) {
		shutdownTasks.push(
			mongoose.connection.close().then(() => {
				log.info("✅ MongoDB connection closed");
			})
		);
	}

	try {
		await Promise.race([
			Promise.all(shutdownTasks),
			new Promise((_, reject) => setTimeout(() => reject(new Error("Shutdown timeout")), 10000))
		]);
		log.success("🚀 Graceful shutdown completed");
	} catch (err) {
		log.error("❌ Error during shutdown:", err.message);
	} finally {
		process.exit(code);
	}
}

// --- Signal handlers ---
function setupSignalHandlers() {
	process.on("SIGTERM", () => shutdown(0, "SIGTERM"));
	process.on("SIGINT", () => shutdown(0, "SIGINT"));
	process.on("SIGUSR2", () => shutdown(0, "SIGUSR2"));

	process.on("uncaughtException", (err) => {
		log.error("❗ Uncaught Exception:", {
			message: err.message,
			stack: isDevelopment ? err.stack : undefined
		});
		shutdown(1, "UNCAUGHT_EXCEPTION");
	});

	process.on("unhandledRejection", (reason) => {
		log.error("❗ Unhandled Promise Rejection:", {
			reason: reason instanceof Error ? reason.message : String(reason),
			stack: isDevelopment && reason instanceof Error ? reason.stack : undefined
		});
		shutdown(1, "UNHANDLED_REJECTION");
	});

	if (isDevelopment) {
		process.on("warning", (warning) => {
			log.warn("⚠️ Node Warning:", warning.message);
		});
	}
}

// --- DB Events ---
function setupDatabaseHandlers() {
	mongoose.connection.on("disconnected", () => {
		log.error("❌ MongoDB disconnected unexpectedly");
		if (!isShuttingDown) shutdown(1, "DB_DISCONNECTED");
	});

	mongoose.connection.on("error", (err) => {
		log.error("❌ MongoDB error:", err.message);
	});

	if (isDevelopment) {
		mongoose.connection.on("reconnected", () => {
			log.info("🔄 MongoDB reconnected");
		});
	}
}

// --- Start server ---
async function startServer() {
	try {
		log.info("🚀 Starting application...");

		if (!dbUrl) {
			log.error("❌ Missing DB_URL in environment.");
			process.exit(1);
		}

		await connectDatabase(dbUrl);
		log.info("✅ Database connected");

		server = app.listen(port, () => {
			log.success(`✅ Server running on port ${port} (${config.env})`);
			if (isDevelopment) {
				log.info(`🔗 http://localhost:${port}`);
				log.info(`🆔 PID: ${process.pid}`);
			}
		});

		server.on("error", (err) => {
			if (err.code === "EADDRINUSE") {
				log.error(`❌ Port ${port} is already in use`);
			} else {
				log.error("❌ Server error:", err.message);
			}
			shutdown(1, "SERVER_ERROR");
		});

		setupDatabaseHandlers();
		setupSignalHandlers();
	} catch (err) {
		log.error("❌ Failed to start application:", err.message);
		if (isDevelopment) log.error("📦 Stack:", err.stack);
		process.exit(1);
	}
}

startServer();
