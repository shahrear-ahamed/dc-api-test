const express = require("express");
const router = express.Router();
const { createReferee, deleteReferee, getReferee } = require("./referee.controller");

// CRUD Routes
router.route("/").get(getReferee).post(createReferee).delete(deleteReferee);

module.exports = router;
