const express = require("express");
const router = express.Router();
const {
	uploadServiceDataChunk,
	getServicesByClientNDIS,
	getServicesByStaffName,
	uploadTrackData,
	getProviderTravelByClientNDIS
} = require("./provided-service.controller");

// CRUD Routes
router.route("/").post(uploadServiceDataChunk);

router.post("/uploadTrackData", uploadTrackData);

router.get("/participant/:NDIS", getServicesByClientNDIS);
router.get("/staff/:staffName", getServicesByStaffName);

router.get("/participant/providerTravel/:NDIS", getProviderTravelByClientNDIS);

module.exports = router;
