const mongoose = require("mongoose");
const { Schema } = mongoose;

const ProfileSettingsSchema = new Schema({
	professionalRole: {
		type: [String],
		default: []
	},
	informalRelation: {
		type: [String],
		default: []
	}
});

const SettingsSchema = new Schema(
	{
		profileSettings: ProfileSettingsSchema
	},
	{
		timestamps: true,
		versionKey: false
	}
);

const SettingsModel = mongoose.model("Setting", SettingsSchema);

module.exports = SettingsModel;
