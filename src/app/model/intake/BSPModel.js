const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const bspSchema = new Schema({
	isIntake: {
		type: Boolean,
		required: true
	},
	BSPDetails: {
		practitionerName: {
			type: String,
			required: function () {
				return this.isIntake;
			}
		},
		practitionerOrganisation: {
			type: String,
			required: function () {
				return this.isIntake;
			}
		},
		practitionerEmail: {
			type: String,
			required: function () {
				return this.isIntake;
			}
		},
		practitionerPhone: {
			type: String,
			required: function () {
				return this.isIntake;
			}
		}
	}
});

module.exports = mongoose.model("BSP", bspSchema);
