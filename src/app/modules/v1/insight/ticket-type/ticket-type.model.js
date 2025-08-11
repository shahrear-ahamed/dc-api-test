const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const ticketTypeSchema = new Schema(
	{
		ticketType: { type: String, required: true },
		createdBy: { type: String, required: true },
		createdAt: { type: Date, default: Date.now },
		associatedDepartment: { type: String, default: "default" }
	},
	{
		timestamps: true,
		versionKey: false
	}
);

const TicketType = mongoose.model("TicketType", ticketTypeSchema);
module.exports = TicketType;
