const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const rootCauseSchema = new Schema(
	{
		name: { type: String, required: true },
		createdBy: { type: String, required: true },
		createdAt: { type: Date, default: Date.now },
		associatedDepartment: { type: String, default: "default" }
	},
	{
		timestamps: true,
		versionKey: false
	}
);

const RootCause = mongoose.model("RootCause", rootCauseSchema);
module.exports = RootCause;
