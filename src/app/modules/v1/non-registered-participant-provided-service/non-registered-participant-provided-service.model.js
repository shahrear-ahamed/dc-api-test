const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const nonRegisteredParticipantProvidedServiceSchema = new Schema({
	ndis: {
		type: String
	},
	totalExpense: {
		type: Number,
		default: 0
	},
	providedServices: [
		{
			InventoryItemCode: { type: String },
			Quantity: { type: Number },
			staffName: { type: String },
			dateOfService: { type: Date },
			timeOfService: { type: String },
			unitAmount: { type: Number },
			totalAmount: { type: Number }
		}
	],
	kilometerTraveledService: [
		{
			groupType: { type: String },
			InventoryItemCode: { type: String },
			Description: { type: String },
			Quantity: { type: Number },
			staffName: { type: String },
			dateOfService: { type: Date },
			timeOfService: { type: String },
			unitAmount: { type: Number },
			totalAmount: { type: Number }
		}
	],
	providerTraveledService: [
		{
			groupType: { type: String },
			InventoryItemCode: { type: String },
			Description: { type: String },
			Quantity: { type: Number },
			staffName: { type: String },
			dateOfService: { type: Date },
			timeOfService: { type: String },
			unitAmount: { type: Number },
			totalAmount: { type: Number }
		}
	]
});

const NonRegisteredParticipantProvidedService = mongoose.model(
	"NonRegisteredParticipantProvidedService",
	nonRegisteredParticipantProvidedServiceSchema
);

module.exports = NonRegisteredParticipantProvidedService;
