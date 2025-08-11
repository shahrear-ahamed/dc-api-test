const aws = require("./aws");
const fs = require("fs");
const util = require("util");
const unlinkFile = util.promisify(fs.unlink);

const uploadToSpaces = async (file, spacesPath) => {
	const fileStream = fs.createReadStream(file.path);
	const uploadParams = {
		Bucket: process.env.S3_BUCKET,
		Key: `${spacesPath}/${file.filename}`,
		Body: fileStream,
		ACL: "public-read"
	};

	try {
		const result = await aws.s3Client.upload(uploadParams).promise();
		await unlinkFile(file.path);
		return result;
	} catch (error) {
		await unlinkFile(file.path);
		throw error;
	}
};

const deleteFromSpaces = async (fileKey) => {
	const deleteParams = {
		Bucket: process.env.S3_BUCKET,
		Key: fileKey
	};

	return await aws.s3Client.deleteObject(deleteParams).promise();
};

// Extract file extension and determine document type
const getDocumentType = (url) => {
	const extension = url.split(".").pop().toUpperCase();
	const validTypes = ["PDF", "JPG", "JPEG", "PNG", "MP4", "FIG", "AEP", "MP3", "DOCX"];
	return validTypes.includes(extension) ? extension : "PDF";
};

// Restore deleted object
const restoreToSpaces = async () => {};

const generatePlanYear = (startDate, endDate) => {
	if (!startDate || !endDate) return null;

	const start = new Date(startDate);
	const end = new Date(endDate);

	const startYear = start.getFullYear();
	const endYear = end.getFullYear();

	// If same year, return single year
	if (startYear === endYear) {
		return startYear.toString();
	}

	// If different years, return range
	return `${startYear}-${endYear}`;
};

module.exports = {
	uploadToSpaces,
	deleteFromSpaces,
	getDocumentType,
	restoreToSpaces,
	generatePlanYear
};
