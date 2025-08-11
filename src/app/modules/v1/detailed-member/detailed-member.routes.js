const express = require("express");
const router = express.Router();
const {
	getAllMembersWithDetails,
	createNewMember,
	updateMember,
	deleteMember,
	uploadTrackData,
	uploadServiceDataChunk,
	getMemberById,
	postUserData,
	addSchedule,
	uploadAvatar,
	uploadDocuments,
	planYearDocuments,
	updateDocuments,
	deleteDocuments
} = require("./detailed-member.controller");
const DetailedMember = require("./detailed-member.model");
const upload = require("@src/app/middleware/multer.middleware");

// CRUD Routes
router
	.route("/")
	.get(getAllMembersWithDetails)
	.post(createNewMember)
	.put(updateMember)
	.delete(deleteMember);

router.get("/:id", getMemberById);

router.route("/get-member-data").post(postUserData);

router.route("/:id/avatar").post(
	upload.single("avatar", {
		fileSize: 0.5 * 1024 * 1024,
		spacesPath: (req) => `portal/participant/${req.params.id}/profile`,
		acceptFormats: ["image/jpeg", "image/png", "image/jpg"],
		getOldFileKey: async (req) => {
			const user = await DetailedMember.findById(req.params.id);
			return user?.details?.avatar;
		}
	}),
	uploadAvatar
);

router.post("/uploadTrackData", uploadTrackData);
router.post("/uploadServiceDataChunk", uploadServiceDataChunk);

router.post("/:id/schedule", addSchedule);

router.post(
	"/:id/documents",
	upload.single("document", {
		fileSize: 20 * 1024 * 1024,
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
	uploadDocuments
);

router.get("/:id/documents/:planYearId", planYearDocuments);

router
	.route("/:id/documents/:planYearId/:documentId")
	.put(
		upload.single("document", {
			fileSize: 20 * 1024 * 1024,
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
		updateDocuments
	)
	.delete(deleteDocuments);

module.exports = router;
