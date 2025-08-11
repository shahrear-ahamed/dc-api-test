require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
const connectDB = require("./config/DBConfig");
const careViewBudget = require("./utils/careViewBudget");
const authenticationMiddleware = require("./app/middleware/authentication.middleware");

// Import cron job for automation
// require('./cronJob');

connectDB();

const app = express();
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const PORT = process.env.PORT || 4000;

// Allowed origin from environment variables
const allowedOrigins = process.env.ALLOWED_ORIGINS;
const origins = allowedOrigins?.split(",");

// Middleware to restrict access based on Origin
// const restrictAccess = (req, res, next) => {
//   const origin = req.get('Origin') || req.get('Referer');
//   if (origin && origin.startsWith(origin[0])) {
//     next(); // Allow access
//   } else {
//     res.status(403).json({ message: 'Access denied. Unauthorized origin.' });
//   }
// };

app.use(express.urlencoded({ extended: false }));
app.use(express.json());
// app.use(fileUpload());

// Apply CORS
app.use(
	cors({
		origin: origins,
		methods: ["GET", "POST", "PUT", "DELETE"],
		credentials: true
	})
);

const NDIS = 430938246;

// Routes protected by restrictAccess middleware
app.get("/", authenticationMiddleware, async (_req, res) => {
	const data = await careViewBudget(NDIS);
	res.json(data); // Return data only for allowed origin
});

app.post("/", authenticationMiddleware, async (req, res) => {
	console.log(req.body);
	res.status(200).json(req.body); // Return data only for allowed origin
});

// Update the size limit for JSON and URL encoded data
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Define other protected routes
app.use("/members", authenticationMiddleware, require("./routes/member")); // ✅
app.use("/membersWithDetails", authenticationMiddleware, require("./routes/memberWithDetails")); // ✅
app.use("/insights", authenticationMiddleware, require("./routes/Insight_routes/insightRoute")); // ✅
app.use("/user", require("./routes/authRoute")); // ✅
app.use("/events", authenticationMiddleware, require("./routes/eventsRoute")); // ✅
app.use("/projects", authenticationMiddleware, require("./routes/projectsRoute")); // ✅

// intake
app.use("/referee", authenticationMiddleware, require("./routes/intake/refereeRoute"));
app.use("/participant", authenticationMiddleware, require("./routes/intake/participantRoute"));
app.use("/bsp", authenticationMiddleware, require("./routes/intake/BSPRoute"));

app.use("/alliedHealth", authenticationMiddleware, require("./routes/intake/alliedHealthRoute"));
app.use(
	"/planManagedOrganisation",
	authenticationMiddleware,
	require("./routes/intake/planManagedOrganisationRoute")
);

// price arrangement
app.use(
	"/subCategory",
	authenticationMiddleware,
	require("./routes/priceArrangement/subCategoryRoute")
); // ✅
app.use(
	"/supportItem",
	authenticationMiddleware,
	require("./routes/priceArrangement/supportItemRoute")
); // ✅
app.use(
	"/priceArrangements",
	authenticationMiddleware,
	require("./routes/priceArrangement/priceArrangementsRoute")
); // ✅
app.use("/sales", authenticationMiddleware, require("./routes/sales")); // ✅
app.use("/staff", authenticationMiddleware, require("./routes/staffRoute")); // ✅
app.use("/department", authenticationMiddleware, require("./routes/departmentRoute")); // ✅
app.use("/position", authenticationMiddleware, require("./routes/positionRoute")); // ✅
app.use("/CSVTrack", authenticationMiddleware, require("./routes/CSVTrackRoute")); // ✅

app.use("/disabilities", authenticationMiddleware, require("./routes/DisabilityRoute")); // ✅

app.use(
	"/nonRegisteredParticipantProvidedService",
	authenticationMiddleware,
	require("./routes/NonRegisteredParticipantProvidedServiceRoute")
); // ✅

// Insight backend APIs
app.use("/insight", authenticationMiddleware, require("./routes/Insight_routes/insightRoute")); // ✅
app.use(
	"/insightCategory",
	authenticationMiddleware,
	require("./routes/Insight_routes/insightCategoryRoute")
); // ✅
app.use(
	"/insightTicketType",
	authenticationMiddleware,
	require("./routes/Insight_routes/ticketTypeRoutes")
); // ✅
app.use(
	"/insightRootCause",
	authenticationMiddleware,
	require("./routes/Insight_routes/rootCauseRoutes")
); // ✅
app.use(
	"/insightBusinessImpact",
	authenticationMiddleware,
	require("./routes/Insight_routes/businessImpactRoutes")
); // ✅

app.use("/transcribe", require("./routes/transcribeRoute")); // ✅

app.use("/tickets", authenticationMiddleware, require("./routes/ticket.route")); // ✅

// app.use("/testNotification", restrictAccess, require("./routes/testNotificationRoutes"));// ✅

// Direct Support Participant Profile Route
app.use(
	"/DSParticipantProfile",
	authenticationMiddleware,
	require("./routes/DSParticipantProfileRoute")
); // ✅

app.use("/ds-participant-profile", authenticationMiddleware, require("./routes/notebooksRoute")); // ✅

// Profile route
app.use("/profiles", authenticationMiddleware, require("./routes/profileRoute")); // ✅

// Provided Services Route
app.use("/providedServices", authenticationMiddleware, require("./routes/providedServicesRoute")); // ✅

app.use("/goals", authenticationMiddleware, require("./routes/goalsRoute")); // ✅
// Staff Travel Route
app.use("/staffTravel", authenticationMiddleware, require("./routes/StaffTravelRoute")); // ✅

// compare staff travel and provided travel
app.use("/compare", authenticationMiddleware, require("./routes/compare.route")); // ✅

// Ai Chat
app.use("/pdf", authenticationMiddleware, require("./routes/AiChatRoute")); // ✅

/**
 * New code after refactor start
 *
 */

// settings
app.use("/settings", authenticationMiddleware, require("./routes/settings.route")); // ✅

// Catch-all middleware to block undefined routes
app.all("*", (_req, res) => {
	res.status(403).json({ message: "Access to this API route is forbidden" });
});

mongoose.connection.once("open", () => {
	console.log("Connected to DB");
	app.listen(PORT, () => {
		console.log(`Server started at ${PORT}`);
	});
});
