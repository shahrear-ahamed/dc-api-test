const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const planManagedOrganisation = new Schema({
	managementName: {
		type: String,
		required: true
	},
	organisation: {
		type: String,
		required: true
	},
	email: {
		type: String,
		required: true
	},
	phone: {
		type: String,
		required: true
	}
});

module.exports = mongoose.model("PlanManagedOrganisation", planManagedOrganisation);
