const express = require("express");
const router = express.Router();
const memberWithDetailsController = require("../app/controller/memberWithDetailsController");
const upload = require("../app/middleware/multer.middleware");
const DetailedMember = require("../app/model/DetailedMember");

router
	.route("/")
	.get(memberWithDetailsController.getAllMembersWithDetails)
	.post(memberWithDetailsController.createNewMember)
	.put(memberWithDetailsController.updateMember)
	.delete(memberWithDetailsController.deleteMember);

router.get("/:id", memberWithDetailsController.getMemberById);

router.route("/get-member-data").post(memberWithDetailsController.postUserData);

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
	memberWithDetailsController.uploadAvatar
);

router.post("/uploadTrackData", memberWithDetailsController.uploadTrackData);
router.post("/uploadServiceDataChunk", memberWithDetailsController.uploadServiceDataChunk);

router.post("/:id/schedule", memberWithDetailsController.addSchedule);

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
	memberWithDetailsController.uploadDocuments
);

router.get("/:id/documents/:planYearId", memberWithDetailsController.planYearDocuments);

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
		memberWithDetailsController.updateDocuments
	)
	.delete(memberWithDetailsController.deleteDocuments);

module.exports = router;
