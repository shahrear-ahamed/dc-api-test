const { S3Client } = require("@aws-sdk/client-s3");

const s3Client = new S3Client({
	endpoint: process.env.S3_ENDPOINT,
	region: process.env.S3_REGION,
	credentials: {
		accessKeyId: process.env.S3_KEY,
		secretAccessKey: process.env.S3_SECRET
	},
	forcePathStyle: true
});

module.exports = {
	s3Client
};
