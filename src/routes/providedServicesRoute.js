const express = require("express");
const router = express.Router();

const providedServiceController = require("../app/controller/providedServiceController");

router.route("/").post(providedServiceController.uploadServiceDataChunk);

router.post("/uploadTrackData", providedServiceController.uploadTrackData);

router.get("/participant/:NDIS", providedServiceController.getServicesByClientNDIS);
router.get("/staff/:staffName", providedServiceController.getServicesByStaffName);

router.get(
	"/participant/providerTravel/:NDIS",
	providedServiceController.getProviderTravelByClientNDIS
);

module.exports = router;
