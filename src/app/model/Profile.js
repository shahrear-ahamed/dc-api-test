// const mongoose = require("mongoose");
// const { Schema } = mongoose;
// const autopopulate = require("mongoose-autopopulate");

// const ProfileSchema = new Schema(
// 	{
// 		firstName: {
// 			type: String,
// 			trim: true,
// 			required: true
// 		},
// 		lastName: {
// 			type: String,
// 			trim: true
// 		},
// 		preferredName: {
// 			type: String
// 		},
// 		supportType: {
// 			type: String,
// 			enum: ["Formal", "Informal"],
// 			required: true
// 		},
// 		organisation: {
// 			type: String,
// 			trim: true,
// 			validate: {
// 				validator: function () {
// 					if (this.supportType === "Formal") {
// 						return this.organisation?.trim() !== "";
// 					}
// 					return true;
// 				},
// 				message: "Organisation is required for Formal users"
// 			}
// 		},
// 		professionalRole: {
// 			type: String,
// 			validate: {
// 				validator: function () {
// 					if (this.supportType === "Formal") {
// 						return this.professionalRole?.trim() !== "";
// 					}
// 					return true;
// 				},
// 				message: "Professional role is required for Formal users"
// 			}
// 		},
// 		email: {
// 			type: String,
// 			trim: true,
// 			lowercase: true,
// 			match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// 		},
// 		phone: {
// 			type: String
// 		},
// 		address: {
// 			fullAddress: String,
// 			street: String,
// 			suburb: String,
// 			state: String,
// 			postCode: String,
// 			city: String,
// 			country: String,
// 			lat: String,
// 			lng: String
// 		},
// 		relations: [
// 			{
// 				participant: {
// 					type: mongoose.Schema.Types.ObjectId,
// 					ref: "ParticipantProfile"
// 				},
// 				relation: {
// 					type: String
// 				},
// 				type: {
// 					type: [String],
// 					default: []
// 				},
// 				dateAdded: {
// 					type: Date,
// 					default: Date.now
// 				}
// 			}
// 		],
// 		avatar: {
// 			type: String
// 		},
// 		website: {
// 			type: String
// 		}
// 	},
// 	{
// 		timestamps: true,
// 		versionKey: false,
// 		toJSON: { virtuals: true },
// 		toObject: { virtuals: true }
// 	}
// );

// ProfileSchema.plugin(autopopulate);

// // Virtual: Full name
// ProfileSchema.virtual("name").get(function () {
// 	return `${this.firstName} ${this.lastName || ""} ${this.preferredName || ""}`.trim();
// });

// // Virtual: Link = number of relations
// ProfileSchema.virtual("link").get(function () {
// 	return this.relations?.length || 0;
// });

// module.exports = mongoose.model("Profile", ProfileSchema);
