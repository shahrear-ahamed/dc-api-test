const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const refereeSchema = new Schema(
	{
		name: {
			type: String,
			required: true
		},
		email: {
			type: String,
			required: true,
			unique: true
		},
		phone: {
			type: String,
			required: true
		},
		organisation: {
			type: String,
			required: true
		},
		department: {
			type: String,
			required: true
		},
		userPosition: {
			type: String,
			required: true
		},
		userName: {
			type: String,
			required: true
		},
		userDepartment: [
			{
				type: String,
				require: true
			}
		]
	},
	{
		timestamps: true,
		versionKey: false
	}
);

const Referee = mongoose.model("Referee", refereeSchema);
module.exports = Referee;
