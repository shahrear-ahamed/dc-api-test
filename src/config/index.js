const path = require("path");
const dotenv = require("dotenv");
const fs = require("fs");
const log = require("@src/utils/log");

// Determine current environment
const NODE_ENV = process.env.NODE_ENV || "development";
const envFile = path.resolve(process.cwd(), `.env.${NODE_ENV}`);

// Load environment file
if (fs.existsSync(envFile)) {
	dotenv.config({ path: envFile });
	log.success(`✅ Loaded env file: .env.${NODE_ENV}`);
} else {
	dotenv.config(); // Fallback to default .env
	log.error(`⚠️ .env.${NODE_ENV} not found. Loaded default .env`);
}

// Export config object
module.exports = {
	env: NODE_ENV,
	isDevelopment: NODE_ENV === "development",
	port: process.env.PORT || 4000,
	dbUrl: process.env.DB_URL,

	// App URLs
	decentCarePortalUrl: process.env.DECENT_CARE_PORTAL_URL,
	decentCareAppUrl: process.env.DECENT_CARE_APP_URL,

	// Auth & Security
	secretKey: process.env.SECRET_KEY,
	jwtSecret: process.env.JWT_SECRET,
	saltRounds: Number(process.env.SALT) || 10,

	// Email
	gmailUserAccount: process.env.GMAIL_USER_ACCOUNT,
	gmailUserPassword: process.env.GMAIL_USER_PASSWORD,

	// Twilio
	twilio: {
		accountSid: process.env.TWILIO_ACCOUNT_SID,
		authToken: process.env.TWILIO_AUTH_TOKEN,
		messagingServiceSid: process.env.TWILIO_MESSAGING_SERVICE_SID
	},

	// S3 / DigitalOcean Spaces
	s3: {
		region: process.env.DO_SPACES_REGION,
		bucket: process.env.S3_BUCKET,
		key: process.env.S3_KEY,
		secret: process.env.S3_SECRET,
		endpoint: process.env.S3_ENDPOINT,
		cdnEndpoint: process.env.S3_CDN_ENDPOINT
	},

	// AI / Pinecone
	openAiApi: process.env.OPEN_AI_API,
	pinecone: {
		apiKey: process.env.PINECONE_API_KEY,
		indexName: process.env.PINECONE_INDEX_NAME,
		environment: process.env.PINECONE_ENVIRONMENT
	},

	// Care/Lookout services
	careViewURL: process.env.CARE_VIEW_URL,
	subscriptionKey: process.env.SUBSCRIPTION_KEY,
	lookoutURL: process.env.LOOKOUT_URL,
	lookoutToken: process.env.LOOKOUT_TOKEN,

	// App behavior
	hourlyRate: Number(process.env.HOURLY_RATE) || 18,
	allowedOrigins: process.env.ALLOWED_ORIGINS
		? process.env.ALLOWED_ORIGINS.split(",").map((origin) => origin.trim())
		: []
};
