// const mongoose = require('mongoose');

// const Schema = mongoose.Schema;

// const MeetingScheduleSchema = new Schema({
//   start: {
//     type: Date,
//     required: true,
//   },
//   end: {
//     type: Date,
//     required: true,
//   },
//   title: {
//     type: String,
//     default: 'Meeting',
//   },
//   notes: {
//     type: String,
//   },
//   staffId: {
//     type: String,
//   },
//   staffName: {
//     type: String,
//   },
//   participantId: {
//     type: String,
//   },
//   participantName: {
//     type: String,
//   },
// });

// const YearlyPlanSchema = new Schema(
//   {
//     planYear: {
//       type: String,
//       required: true,
//       validate: {
//         validator: (v) => (
//             /^\d{4}$/.test(v) && parseInt(v) >= 2020 && parseInt(v) <= 2050
//           ),
//         message: 'Plan year must be a valid 4-digit year between 2020 and 2050',
//       },
//     },
//     planStatus: {
//       type: String,
//       enum: ['ACTIVE', 'EXPIRED', 'DRAFT', 'ARCHIVED'],
//       default: 'ACTIVE',
//     },
//     documents: [
//       {
//         documentName: {
//           type: String,
//           required: true,
//           trim: true,
//         },
//         description: {
//           type: String,
//           trim: true,
//           default: '',
//         },
//         documentUrl: {
//           type: String,
//           required: true,
//         },
//         documentType: {
//           type: String,
//           required: true,
//           enum: [
//             'PDF',
//             'JPG',
//             'JPEG',
//             'PNG',
//             'MP4',
//             'FIG',
//             'AEP',
//             'MP3',
//             'DOCX',
//           ],
//           uppercase: true,
//         },
//         source: {
//           required: true,
//           type: String,
//           enum: ['Document', 'Other'],
//           default: 'Other',
//         },
//         size: {
//           type: Number,
//           required: true,
//           max: 20971520,
//           default: 0,
//         },
//         hasExpiry: {
//           type: Boolean,
//           default: false,
//         },
//         expiryDate: {
//           type: Date,
//           validate: {
//             validator: function (value) {
//               // Only validate expiry date if hasExpiry is true
//               return !this.hasExpiry || (this.hasExpiry && value != null);
//             },
//             message: 'Expiry date is required when hasExpiry is true',
//           },
//         },
//         uploadTime: {
//           type: Date,
//           default: Date.now,
//           immutable: true,
//         },
//         uploadedBy: {
//           type: mongoose.Schema.Types.ObjectId,
//           ref: 'User',
//           required: true,
//         },
//       },
//     ],
//   },
//   {
//     timestamps: true,
//   }
// );

// const detailedMemberSchema = new Schema({
//   name: {
//     type: String,
//     required: true,
//   },
//   phone: {
//     type: String,
//   },
//   email: {
//     type: String,
//     unique: true,
//   },
//   budget: {
//     type: Number,
//     default: 0,
//   },
//   totalExpenditure: {
//     type: Number,
//     default: 0,
//   },
//   ndis: {
//     type: String,
//     required: true,
//   },
//   serviceType: {
//     type: String,
//   },
//   coordinatorName: {
//     type: String,
//   },
//   community: {
//     type: String,
//   },
//   isOver: {
//     type: Boolean,
//     default: false,
//   },
//   isUnder: {
//     type: Boolean,
//     default: false,
//   },
//   actionTaken: {
//     type: Boolean,
//     default: false,
//   },
//   actionsArray: [
//     {
//       userName: { type: String },
//       time: { type: Date, default: Date.now },
//       actionDetails: { type: String },
//     },
//   ],
//   events: {
//     type: [
//       {
//         eventId: { type: String, required: true },
//         eventName: { type: String, required: true },
//         eventType: { type: String },
//         eventStartDate: { type: Date },
//         eventEndDate: { type: Date },
//         attendance: {
//           type: String,
//           enum: ['Attended', 'Not Attended'],
//           required: true,
//         },
//         attendedHours: { type: Number },
//       },
//     ],
//     default: [],
//   },
//   outlookId: {
//     type: String,
//   },
//   archived: {
//     type: Boolean,
//     default: false,
//   },
//   cohort: [
//     {
//       type: String,
//     },
//   ],
//   engagement: {
//     current_week: {
//       type: Number,
//       default: 0,
//     },
//     previous_week: {
//       type: Number,
//       default: 0,
//     },
//     change: {
//       type: Number,
//       default: 0,
//     },
//   },
//   documentHub: [YearlyPlanSchema],
//   details: {
//     type: {
//       clientInfo: {
//         suburb: { type: String },
//         status: { type: String, enum: ['Active', 'Inactive'] },
//       },
//       address: {
//         type: String,
//       },
//       reference: { type: String },
//       contractNumber: { type: String },
//       startDate: { type: Date },
//       endDate: { type: Date },
//       commencementDate: {
//         type: Date,
//       },
//       ndisPlanStartDate: { type: Date },
//       ndisPlanEndDate: { type: Date },
//       totalFunding: { type: Number },
//       totalAllocated: { type: Number },
//       totalRemaining: { type: Number },
//       totalDelivered: { type: Number },
//       totalClaimed: { type: Number },
//       totalUnclaimed: { type: Number },
//       status: { type: String, enum: ['Active', 'Inactive'] },
//       dob: { type: Date },
//       avatar: { type: String },
//       hasEmergencyContact: {
//         type: Boolean,
//       },
//       emergencyContact: {
//         emergencyContactName: {
//           type: String,
//         },
//         emergencyContactPhone: {
//           type: String,
//         },
//         emergencyContactRelation: {
//           type: String,
//         },
//         emergencyContactEmail: {
//           type: String,
//         },
//       },
//       planBudgets: [
//         {
//           categoryId: { type: String },
//           category: { type: String },
//           group: { type: String },
//           budget: { type: Number },
//           unallocated: { type: Number },
//           delivered: { type: Number },
//           remaining: { type: Number },
//         },
//       ],
//     },
//     required: false,
//     default: {},
//   },
//   providedServices: [
//     {
//       groupType: { type: String },
//       InventoryItemCode: { type: String },
//       Description: { type: String },
//       Quantity: { type: Number },
//       staffName: { type: String },
//       dateOfService: { type: Date },
//       timeOfService: { type: String },
//       unitAmount: { type: Number },
//       totalAmount: { type: Number },
//     },
//   ],
//   kilometerTraveledService: [
//     {
//       groupType: { type: String },
//       InventoryItemCode: { type: String },
//       Description: { type: String },
//       Quantity: { type: Number },
//       staffName: { type: String },
//       dateOfService: { type: Date },
//       timeOfService: { type: String },
//       unitAmount: { type: Number },
//       totalAmount: { type: Number },
//       signature: { type: String },
//     },
//   ],
//   providerTraveledService: [
//     {
//       groupType: { type: String },
//       InventoryItemCode: { type: String },
//       Description: { type: String },
//       Quantity: { type: Number },
//       staffName: { type: String },
//       dateOfService: { type: Date },
//       timeOfService: { type: String },
//       unitAmount: { type: Number },
//       totalAmount: { type: Number },
//     },
//   ],
//   participantIncidentReports: [
//     {
//       staffName: { type: String },
//       staffEmail: { type: String },
//       incidentReportedBy: { type: String },
//       contactDetails: { type: String },
//       dateOfIncident: { type: Date },
//       timeOfIncident: { type: String },
//       streetAddress1: { type: String },
//       streetAddress2: { type: String },
//       city: { type: String },
//       state: { type: String },
//       postalCode: { type: String },
//       anyWitnesses: { type: Boolean },
//       describe: { type: String },
//       anyInjury: { type: Boolean },
//     },
//   ],
//   ROC: {
//     ROCTable: [
//       {
//         SupportItemName: String,
//         SupportItemNumber: String,
//         Price: Number,
//         Day: String,
//         StartTime: String,
//         Quantity: Number,
//         EndTime: String,
//         Frequency: String,
//         Cost: Number,
//         MonthlyCost: Number,
//         PricingType: String,
//       }
//     ],
//     budgetStatus: {
//       remainingFunds: Number,
//       weeksRemaining: Number,
//       monthsRemaining: Number,
//       totalPlannedCost: Number,
//       plannedBudgetLeft: Number,
//       numberOfWeekBudget: Number,
//       weeksLess: Number,
//       totalMonthlyCost: Number,
//     },
//   },
//   // Add the meetingSchedules array
//   meetingSchedules: [MeetingScheduleSchema],
// });

// module.exports = mongoose.model('DetailedMember', detailedMemberSchema);
