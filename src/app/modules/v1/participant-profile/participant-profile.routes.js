const express = require("express");
const router = express.Router();
const {
	createProfile,
	getAllProfiles,
	getProfileById,
	deleteProfile,
	updateProfile,
	uploadProfileImage,
	uploadDocument,
	planYearDocuments,
	archivedDocument,
	updateDocuments,
	deleteDocuments
} = require("./participant-profile.controller");
const ParticipantProfile = require("./participant-profile.model");
const upload = require("@src/app/middleware/multer.middleware");

// CRUD Routes
router.post("/create", createProfile);
router.get("/", getAllProfiles);
router.get("/:id", getProfileById);
router.delete("/:id", deleteProfile);
router.put("/:id", updateProfile);

router.post(
	"/:id/upload/profile",
	upload.single("avatar", {
		fileSize: 1 * 1024 * 1024,
		spacesPath: (req) => `portal/participant/${req.params.id}/profile`,
		acceptFormats: ["image/jpeg", "image/png", "image/jpg"],
		getOldFileKey: async (req) => {
			const user = await ParticipantProfile.findById(req.params.id);
			return user?.participantInformation?.avatar ? user?.participantInformation.avatar : null;
		}
	}),
	uploadProfileImage
);

router.post(
	"/:id/upload/documents",
	upload.single("document", {
		fileSize: 5 * 1024 * 1024,
		spacesPath: (req) => `portal/participant/${req.params.id}/documents`,
		acceptFormats: [
			"application/pdf",
			"image/jpeg",
			"image/png",
			"image/jpg",
			"video/mp4",
			"application/postscript",
			"application/epub+zip",
			"audio/mpeg",
			"application/vnd.openxmlformats-officedocument.wordprocessingml.document"
		]
	}),
	uploadDocument
);

router.get("/:id/documents/:planYearId", planYearDocuments);

router
	.route("/:id/documents/:planYearId/:documentId")
	.put(updateDocuments)
	.put(archivedDocument)
	.delete(deleteDocuments);

router.route("/:id/documents/:planYearId/:documentId/archived").put(archivedDocument);

module.exports = router;
