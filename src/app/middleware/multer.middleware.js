const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { uploadToSpaces, deleteFromSpaces } = require("@src/utils/fileStorage");

// Create uploads directory
const uploadsDir = path.join(__dirname, "../../uploads");
if (!fs.existsSync(uploadsDir)) {
	fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
	destination: (_req, _file, cb) => cb(null, uploadsDir),
	filename: (_req, file, cb) => {
		const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
		cb(null, `${file.fieldname}-${uniqueSuffix}${path.extname(file.originalname)}`);
	}
});

const createMulterInstance = (options) => {
	return multer({
		storage,
		fileFilter: (_req, file, cb) => {
			if (options.acceptFormats.includes(file.mimetype)) {
				cb(null, true);
			} else {
				cb(new Error(`Invalid file type. Only ${options.acceptFormats.join(", ")} are allowed.`));
			}
		},
		limits: {
			fileSize: options.fileSize,
			files: options.bulkLimit || 1
		}
	});
};

const getDynamicPath = (req, options) => {
	if (typeof options.spacesPath === "function") {
		return options.spacesPath(req);
	}
	return options.spacesPath;
};

const upload = {
	single: (fieldName, options) => {
		const multerMiddleware = createMulterInstance(options).single(fieldName);

		return (req, res, next) => {
			multerMiddleware(req, res, async (err) => {
				if (err) return next(err);

				try {
					if (req.file) {
						// Generate dynamic path
						const dynamicPath = getDynamicPath(req, options);

						// Handle old file deletion logic
						const oldFileKey = options.getOldFileKey ? await options.getOldFileKey(req) : null;

						// Upload new file with dynamic path
						const uploadResult = await uploadToSpaces(req.file, dynamicPath);

						// Add the upload result properties to req.file
						req.file.key = uploadResult.key;
						req.file.url = uploadResult.Location;

						// Keep the uploadedFile for backward compatibility if needed
						req.uploadedFile = uploadResult.Key;

						// Delete old file if exists
						if (oldFileKey) {
							try {
								await deleteFromSpaces(oldFileKey);
								req.oldFileDeleted = true;
							} catch (deleteError) {
								console.error("Failed to delete old file:", deleteError);
								req.oldFileDeleted = false;
							}
						}
					}
					next();
				} catch (error) {
					next(error);
				}
			});
		};
	},

	array: (fieldName, options) => {
		const multerMiddleware = createMulterInstance(options).array(fieldName, options.bulkLimit);

		return (req, res, next) => {
			multerMiddleware(req, res, async (err) => {
				if (err) return next(err);

				try {
					if (req.files?.length > 0) {
						// Generate dynamic path
						const dynamicPath = getDynamicPath(req, options);

						// Handle old files deletion logic
						const oldFileKeys = options.getOldFileKeys ? await options.getOldFileKeys(req) : [];

						// Upload new files with dynamic path
						const uploadPromises = req.files.map((file) => uploadToSpaces(file, dynamicPath));
						const uploadResults = await Promise.all(uploadPromises);

						// Add key and url to each file in req.files
						req.files.forEach((file, index) => {
							const uploadResult = uploadResults[index];
							file.key = uploadResult.key;
							file.url = uploadResult.Location;
						});

						// Keep the uploadedFiles for backward compatibility if needed
						req.uploadedFiles = uploadResults.map((file) => ({
							key: file.Key,
							url: file.Location
						}));

						// Delete old files if exist
						if (oldFileKeys.length > 0) {
							const deletePromises = oldFileKeys.map(async (key) => {
								try {
									await deleteFromSpaces(key);
									return { key, deleted: true };
								} catch (error) {
									return { key, deleted: false, error: error.message };
								}
							});
							req.oldFilesDeleted = await Promise.all(deletePromises);
						}
					}
					next();
				} catch (error) {
					next(error);
				}
			});
		};
	}
};

module.exports = upload;
