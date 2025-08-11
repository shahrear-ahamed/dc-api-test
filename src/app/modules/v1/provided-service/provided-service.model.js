const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const ProvidedServiceSchema = new Schema(
	{
		InventoryItemCode: {
			type: String
		},
		ServiceName: {
			type: String,
			required: true
		},
		Description: {
			type: String
		},
		Quantity: {
			type: Number,
			required: true
		},
		staffName: {
			type: String
		},
		staffId: {
			type: Schema.Types.ObjectId,
			ref: "Staff"
		},
		clientName: {
			type: String
		},
		NDIS: {
			type: String
		},
		participantId: {
			type: Schema.Types.ObjectId,
			ref: "ParticipantProfile"
		},
		dateOfService: {
			type: Date,
			required: true
		},
		timeOfService: {
			type: String
		},
		unitAmount: {
			type: Number,
			required: true
		},
		totalAmount: {
			type: Number,
			required: true
		},
		week: {
			type: Number,
			required: true
		}
	},
	{
		timestamps: true,
		versionKey: false
	}
);

const ProvidedService = mongoose.model("ProvidedService", ProvidedServiceSchema);

module.exports = ProvidedService;
