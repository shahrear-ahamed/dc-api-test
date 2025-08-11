const express = require("express");
const v1Routes = require("./v1");

const router = express.Router();

router.use("/v1", v1Routes);

// Future support for versioning
// const v2Routes = require('./v2');
// router.use('/v2', v2Routes);

module.exports = router;
