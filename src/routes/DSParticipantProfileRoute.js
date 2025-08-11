const express = require("express");
const router = express.Router();
const DSParticipantProfileController = require("../app/controller/DSParticipantProfileController");
const ParticipantProfile = require("../app/model/ParticipantProfile");
const upload = require("../app/middleware/multer.middleware");

router.post("/create", DSParticipantProfileController.createProfile);
router.get("/", DSParticipantProfileController.getAllProfiles);
router.get("/:id", DSParticipantProfileController.getProfileById);
router.delete("/:id", DSParticipantProfileController.deleteProfile);
router.put("/:id", DSParticipantProfileController.updateProfile);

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
	DSParticipantProfileController.uploadProfileImage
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
	DSParticipantProfileController.uploadDocument
);

router.get("/:id/documents/:planYearId", DSParticipantProfileController.planYearDocuments);

router
	.route("/:id/documents/:planYearId/:documentId")
	.put(DSParticipantProfileController.updateDocuments)
	.put(DSParticipantProfileController.archivedDocument)
	.delete(DSParticipantProfileController.deleteDocuments);

router
	.route("/:id/documents/:planYearId/:documentId/archived")
	.put(DSParticipantProfileController.archivedDocument);

module.exports = router;
