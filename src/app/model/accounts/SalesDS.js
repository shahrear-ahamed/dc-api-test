const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const DsSaleSchema = new Schema({
	weekStart: {
		type: Date,
		required: true
	},
	weekEnd: {
		type: Date,
		required: true
	},
	weekNumber: {
		type: Number,
		required: true
	},
	communitySales: [
		{
			community: {
				name: String,
				commAcc: {
					sales: Number,
					hours: Number,
					rate: Number
				}
			},
			communitySales: {
				type: Number,
				default: 0
			}
		}
	]
	// expenses:{
	//     expenseType:[{
	//         name : {type : String},
	//         expense : {type : Number}
	//     }],
	//     total:{
	//         type: Number
	//     }

	// }
});

DsSaleSchema.virtual("totalSales").get(function () {
	return this.communitySales.reduce((total, community) => {
		return total + community.communitySale;
	}, 0);
});

module.exports = mongoose.model("DsSale", DsSaleSchema);
