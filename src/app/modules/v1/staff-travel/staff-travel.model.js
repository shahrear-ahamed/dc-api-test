const mongoose = require("mongoose");
const autopopulate = require("mongoose-autopopulate");

const StaffTravelSchema = new mongoose.Schema(
	{
		Description: { type: String },
		Quantity: { type: Number },
		userId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			autopopulate: { select: "name email" }
		},
		dateOfService: { type: Date },
		signature: { type: String },
		participantId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "ParticipantProfile",
			autopopulate: {
				select:
					"participantInformation.firstName participantInformation.lastName participantInformation.preferredName"
			}
		},
		consent: { type: Boolean },

		groupType: { type: String },
		InventoryItemCode: { type: String },
		staffName: { type: String },
		timeOfService: { type: String },
		unitAmount: { type: Number },
		totalAmount: { type: Number },
		participantName: { type: String }
	},
	{
		timestamps: true,
		versionKey: false
	}
);

StaffTravelSchema.plugin(autopopulate);

const StaffTravel = mongoose.model("StaffTravel", StaffTravelSchema);

module.exports = StaffTravel;
