// const mongoose = require('mongoose');
// const {
//   convertEmptyStringToNull,
// } = require('../../utils/convertEmptyStringToNull');
// const Schema = mongoose.Schema;

// const ParticipantInformationSchema = new Schema(
//   {
//     firstName: String,
//     lastName: String,
//     preferredName: String,
//     email: String,
//     phoneNumber: String,
//     dob: Date,
//     avatar: String,
//     hasLegalGuardian: Boolean,
//     legalGuardianId: {
//       type: Schema.Types.ObjectId,
//       ref: 'Profile',
//       set: convertEmptyStringToNull, // Add this setter
//       validate: {
//         validator: function (value) {
//           // If hasLegalGuardian is true, legalGuardianId must be provided
//           if (this.hasLegalGuardian && !value) {
//             return false;
//           }
//           // If hasLegalGuardian is false, legalGuardianId should not be provided
//           if (!this.hasLegalGuardian && value) {
//             return false;
//           }
//           return true;
//         },
//         message:
//           'Legal Guardian ID is required when hasLegalGuardian is true, and should not be provided when hasLegalGuardian is false',
//       },
//     },
//     hasEmergencyContact: Boolean,
//     emergencyContactId: {
//       type: Schema.Types.ObjectId,
//       ref: 'Profile',
//       set: convertEmptyStringToNull, // Add this setter
//       validate: {
//         validator: function (value) {
//           // If hasEmergencyContact is true, emergencyContactId must be provided
//           if (this.hasEmergencyContact && !value) {
//             return false;
//           }
//           // If hasEmergencyContact is false, emergencyContactId should not be provided
//           if (!this.hasEmergencyContact && value) {
//             return false;
//           }
//           return true;
//         },
//         message:
//           'Emergency Contact ID is required when hasEmergencyContact is true, and should not be provided when hasEmergencyContact is false',
//       },
//     },
//     hasPrimaryContact: Boolean,
//     primaryContactId: {
//       type: Schema.Types.ObjectId,
//       ref: 'Profile',
//       set: convertEmptyStringToNull, // Add this setter
//       validate: {
//         validator: function (value) {
//           // If hasPrimaryContact is true, primaryContactId must be provided
//           if (this.hasPrimaryContact && !value) {
//             return false;
//           }
//           // If hasPrimaryContact is false, primaryContactId should not be provided
//           if (!this.hasPrimaryContact && value) {
//             return false;
//           }
//           return true;
//         },
//         message:
//           'Primary Contact ID is required when hasPrimaryContact is true, and should not be provided when hasPrimaryContact is false',
//       },
//     },
//     address: {
//       fullAddress: String,
//       street: String,
//       suburb: String,
//       state: String,
//       postCode: String,
//       city: String,
//       country: String,
//       lat: String,
//       lng: String,
//     },
//     doesLiveAlone: Boolean,
//     emergencyDCSupport: Boolean,
//   },
//   {
//     timestamps: true,
//     versionKey: false,
//   }
// );

// const DisabilityMedicalConditionSchema = new Schema(
//   {
//     hasBSP: Boolean,
//     hasRestrictivePractice: Boolean,
//     BSPPractitioner: {
//       type: Schema.Types.ObjectId,
//       ref: 'Profile',
//       set: convertEmptyStringToNull, // Add this setter
//       validate: {
//         validator: function (value) {
//           if (this.hasRestrictivePractice && !value) {
//             return false;
//           }
//           if (!this.hasRestrictivePractice && value) {
//             return false;
//           }
//           return true;
//         },
//         message:
//           'BSPPractitioner is required when hasRestrictivePractice is true, and should not be provided when hasRestrictivePractice is false',
//       },
//     },
//     hasBSPPlanProvided: Boolean,
//     hasPrimaryDisability: Boolean,
//     primaryDisabilities: {
//       type: Schema.Types.ObjectId,
//       ref: 'Disability',
//       set: convertEmptyStringToNull, // Add this setter
//       validate: {
//         validator: function (value) {
//           if (this.hasPrimaryDisability && !value) {
//             return false;
//           }
//           if (!this.hasPrimaryDisability && value) {
//             return false;
//           }
//           return true;
//         },
//         message:
//           'Primary Disability is required when hasPrimaryDisability is true, and should not be provided when hasPrimaryDisability is false',
//       },
//     },
//     hasSecondaryDisability: Boolean,
//     secondaryDisability: {
//       type: Schema.Types.ObjectId,
//       ref: 'Disability',
//       set: convertEmptyStringToNull, // Add this setter
//       validate: {
//         validator: function (value) {
//           if (this.hasSecondaryDisability && !value) {
//             return false;
//           }
//           if (!this.hasSecondaryDisability && value) {
//             return false;
//           }
//           return true;
//         },
//         message:
//           'Secondary Disability ID is required when hasSecondaryDisability is true, and should not be provided when hasSecondaryDisability is false',
//       },
//     },
//     hasMedicalCondition: Boolean,
//     medicalConditionDetails: {
//       type: String,
//       validate: {
//         validator: function (value) {
//           if (this.hasMedicalCondition && (!value || value.trim() === '')) {
//             return false;
//           }
//           return true;
//         },
//         message:
//           'Medical condition details are required when hasMedicalCondition is true',
//       },
//     },
//     hasFalseRisk: {
//       type: String,
//       enum: ['true', 'false', 'Not provided'],
//     },
//     hasFalsePlan: Boolean,
//     isDiabetic: {
//       type: String,
//       enum: ['true', 'false', 'Not provided'],
//     },
//     hasDiabeticPlan: Boolean,
//     requireAssistanceMedicationAdministration: Boolean,
//   },
//   {
//     timestamps: true,
//     versionKey: false,
//   }
// );

// const PlanDetailsSchema = new Schema(
//   {
//     planStart: Date,
//     planEnd: Date,
//     hasBudget: { type: Boolean, default: false },
//     budget: {
//       type: Number,
//       validate: {
//         validator: function (value) {
//           // If hasBudget is true, budget should be greater than 0
//           if (this.hasBudget && (!value || value <= 0)) {
//             return false;
//           }
//           return true;
//         },
//         message:
//           'Budget amount is required and must be greater than 0 when hasBudget is true',
//       },
//     },
//     isExistingParticipant: { type: Boolean, default: false },
//     commencementDate: {
//       type: Date,
//     },
//     NDISNumber: String,
//     community: {
//       type: String,
//       enum: ['A', 'B', 'C', 'D', 'E'],
//     },
//     NDISPlanProvided: Boolean,
//     planManagementType: {
//       type: String,
//       enum: ['Plan Managed', 'Agency Managed', 'Self Managed'],
//     },
//     planManagerId: {
//       type: Schema.Types.ObjectId,
//       ref: 'Profile',
//       set: convertEmptyStringToNull, // Add this setter
//       validate: {
//         validator: function (value) {
//           // If planManagementType is 'Plan Managed', planManagerId must be provided
//           if (this.planManagementType === 'Plan Managed' && !value) {
//             return false;
//           }
//           // If planManagementType is not 'Plan Managed', planManagerId should not be provided
//           if (this.planManagementType !== 'Plan Managed' && value) {
//             return false;
//           }
//           return true;
//         },
//         message:
//           'Plan Manager ID is required when plan management type is "Plan Managed", and should not be provided for other management types',
//       },
//     },
//   },
//   {
//     timestamps: true,
//     versionKey: false,
//   }
// );

// const IncidentReportSchema = new Schema(
//   {
//     staffName: String,
//     staffEmail: String,
//     incidentReportedBy: String,
//     contactDetails: String,
//     dateOfIncident: Date,
//     timeOfIncident: String,
//     streetAddress1: String,
//     streetAddress2: String,
//     city: String,
//     state: String,
//     postalCode: String,
//     anyWitnesses: Boolean,
//     describe: String,
//     anyInjury: Boolean,
//   },
//   {
//     timestamps: true,
//     versionKey: false,
//   }
// );

// const ROCSchema = new Schema(
//   {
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
//       },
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
//   {
//     timestamps: true,
//     versionKey: false,
//   }
// );

// const CareTeamSchema = new Schema(
//   {
//     hasSupportCoordination: Boolean,
//     hasOccupationalTherapist: Boolean,
//     hasDetailsOfLAC: Boolean,
//     hasPlanNominee: Boolean,
//     hasAdvocate: Boolean,
//     hasFormalDecisionMaker: Boolean,
//     formalDecisionMakerId: {
//       type: Schema.Types.ObjectId,
//       ref: 'Profile',
//       set: convertEmptyStringToNull, // Add this setter
//       validate: {
//         validator: function (value) {
//           // If hasFormalDecisionMaker is true, formalDecisionMakerId must be provided
//           if (this.hasFormalDecisionMaker && !value) {
//             return false;
//           }
//           // If hasFormalDecisionMaker is false, formalDecisionMakerId should not be provided
//           if (!this.hasFormalDecisionMaker && value) {
//             return false;
//           }
//           return true;
//         },
//         message:
//           'Formal Decision Maker ID is required when hasFormalDecisionMaker is true, and should not be provided when hasFormalDecisionMaker is false',
//       },
//     },
//     // Add careTeamProfileId if it exists in your schema
//     careTeamProfileId: {
//       type: Schema.Types.ObjectId,
//       ref: 'Profile',
//       set: convertEmptyStringToNull,
//     },
//   },
//   {
//     timestamps: true,
//     versionKey: false,
//   }
// );

// const WeeklyEngagementSchema = new Schema(
//   {
//     regular: {
//       lastWeek: {
//         week: { type: String, default: '' },
//         amount: { type: Number, default: 0 },
//       },
//       weekBeforeLast: {
//         week: { type: String, default: '' },
//         amount: { type: Number, default: 0 },
//       },
//     },
//     providerTravel: {
//       lastWeek: {
//         week: { type: String, default: '' },
//         amount: { type: Number, default: 0 },
//       },
//       weekBeforeLast: {
//         week: { type: String, default: '' },
//         amount: { type: Number, default: 0 },
//       },
//     },
//   },
//   {
//     timestamps: true,
//     versionKey: false,
//   }
// );

// const SingleDocumentSchema = new Schema(
//   {
//     documentName: {
//       type: String,
//       required: true,
//       trim: true,
//     },
//     description: {
//       type: String,
//       trim: true,
//       default: '',
//     },
//     documentUrl: {
//       type: String,
//       required: true,
//     },
//     documentType: {
//       type: String,
//       required: true,
//       enum: ['PDF', 'JPG', 'JPEG', 'PNG', 'MP4', 'FIG', 'AEP', 'MP3', 'DOCX'],
//       uppercase: true,
//     },
//     source: {
//       required: true,
//       type: String,
//       enum: ['Document', 'Onboard', 'Notebook', 'Other'],
//       default: 'Other',
//     },
//     size: {
//       type: Number,
//       required: true,
//       max: 20971520, // 20MB limit
//       default: 0,
//     },
//     hasExpiry: {
//       type: Boolean,
//       default: false,
//     },
//     expiryDate: {
//       type: Date,
//       validate: {
//         validator: function (value) {
//           return !this.hasExpiry || (this.hasExpiry && value != null);
//         },
//         message: 'Expiry date is required when hasExpiry is true',
//       },
//     },
//     archived: {
//       type: Boolean,
//       default: false,
//     },
//     uploadTime: {
//       type: Date,
//       default: Date.now,
//       immutable: true,
//     },
//     uploadedBy: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: 'User',
//       required: true,
//     },
//   },
//   {
//     timestamps: true,
//     versionKey: false,
//   }
// );

// const DocumentHubSchema = new Schema(
//   {
//     planYear: {
//       type: String,
//       required: true,
//       validate: {
//         validator: (value) => {
//           const yearRangePattern = /^(\d{4})(-\d{4})?$/;
//           if (!yearRangePattern.test(value)) {
//             return false;
//           }

//           const parts = value.split('-');
//           const startYear = parseInt(parts[0]);
//           const endYear = parts[1] ? parseInt(parts[1]) : startYear;

//           if (startYear < 2020 || startYear > 2050) return false;
//           if (endYear < 2020 || endYear > 2050) return false;
//           if (endYear < startYear) return false;
//           if (endYear - startYear > 3) return false;

//           return true;
//         },
//         message:
//           'Plan year must be in format "YYYY" or "YYYY-YYYY" (e.g., "2024" or "2024-2025")',
//       },
//     },
//     planEndDate: Date,
//     planStatus: {
//       type: String,
//       enum: ['ACTIVE', 'EXPIRED', 'DRAFT', 'ARCHIVED'],
//       default: 'ACTIVE',
//     },
//     documents: [SingleDocumentSchema],
//   },
//   {
//     timestamps: true,
//     versionKey: false,
//   }
// );

// const GoalsSchema = new Schema(
//   {
//     planYear: {
//       type: String,
//       required: true,
//       validate: {
//         validator: (value) => {
//           const yearRangePattern = /^(\d{4})(-\d{4})?$/;
//           if (!yearRangePattern.test(value)) {
//             return false;
//           }

//           const parts = value.split('-');
//           const startYear = parseInt(parts[0]);
//           const endYear = parts[1] ? parseInt(parts[1]) : startYear;

//           if (startYear < 2020 || startYear > 2050) return false;
//           if (endYear < 2020 || endYear > 2050) return false;
//           if (endYear < startYear) return false;
//           if (endYear - startYear > 3) return false;

//           return true;
//         },
//         message:
//           'Plan year must be in format "YYYY" or "YYYY-YYYY" (e.g., "2024" or "2024-2025")',
//       },
//     },
//     planEndDate: Date,
//     planStatus: {
//       type: String,
//       enum: ['ACTIVE', 'EXPIRED', 'DRAFT', 'ARCHIVED'],
//       default: 'ACTIVE',
//     },
//     goals: [],
//   },
//   {
//     timestamps: true,
//     versionKey: false,
//   }
// );

// const CarePlansSchema = new Schema(
//   {
//     planYear: {
//       type: String,
//       required: true,
//       validate: {
//         validator: (value) => {
//           const yearRangePattern = /^(\d{4})(-\d{4})?$/;
//           if (!yearRangePattern.test(value)) {
//             return false;
//           }

//           const parts = value.split('-');
//           const startYear = parseInt(parts[0]);
//           const endYear = parts[1] ? parseInt(parts[1]) : startYear;

//           if (startYear < 2020 || startYear > 2050) return false;
//           if (endYear < 2020 || endYear > 2050) return false;
//           if (endYear < startYear) return false;
//           if (endYear - startYear > 3) return false;

//           return true;
//         },
//         message:
//           'Plan year must be in format "YYYY" or "YYYY-YYYY" (e.g., "2024" or "2024-2025")',
//       },
//     },
//     planEndDate: Date,
//     planStatus: {
//       type: String,
//       enum: ['ACTIVE', 'EXPIRED', 'DRAFT', 'ARCHIVED'],
//       default: 'ACTIVE',
//     },
//     plans: [],
//   },
//   {
//     timestamps: true,
//     versionKey: false,
//   }
// );

// // MAIN PARTICIPANT PROFILE SCHEMA
// const ParticipantProfileSchema = new Schema(
//   {
//     participantInformation: ParticipantInformationSchema,
//     disabilityMedicalCondition: DisabilityMedicalConditionSchema,
//     planDetails: PlanDetailsSchema,
//     ROC: ROCSchema,
//     careTeam: CareTeamSchema,
//     participantIncidentReports: [IncidentReportSchema],
//     documentHub: [DocumentHubSchema],
//     documents: [SingleDocumentSchema],
//     weeklyEngagement: WeeklyEngagementSchema,
//     draft: {
//       type: Boolean,
//       default: true,
//     },
//     archived: {
//       type: Boolean,
//       default: false,
//     },
//     carePlan: [CarePlansSchema],
//     goals: [GoalsSchema],
//     cohort: [String],
//     careTeamMembers: [
//       {
//         profile: {
//           type: Schema.Types.ObjectId,
//           ref: 'Profile',
//           required: true,
//           autopopulate: true,
//         },
//       },
//     ],
//   },
//   {
//     timestamps: true,
//     versionKey: false,
//   }
// );

// // PRE-SAVE VALIDATION
// ParticipantProfileSchema.pre('save', function (next) {
//   // Validate unique plan years for DocumentHub
//   const documentHubPlanYears = this.documentHub.map((hub) => hub.planYear);
//   const uniqueDocumentHubPlanYears = new Set(documentHubPlanYears);

//   if (documentHubPlanYears.length !== uniqueDocumentHubPlanYears.size) {
//     const error = new Error(
//       'Duplicate plan years found in DocumentHub for the same participant'
//     );
//     error.name = 'ValidationError';
//     return next(error);
//   }

//   // Validate unique plan years for Goals
//   const goalsPlanYears = this.goals.map((goal) => goal.planYear);
//   const uniqueGoalsPlanYears = new Set(goalsPlanYears);

//   if (goalsPlanYears.length !== uniqueGoalsPlanYears.size) {
//     const error = new Error(
//       'Duplicate plan years found in Goals for the same participant'
//     );
//     error.name = 'ValidationError';
//     return next(error);
//   }

//   // Validate unique plan years for CarePlans
//   const carePlanYears = this.carePlan.map((plan) => plan.planYear);
//   const uniqueCarePlanYears = new Set(carePlanYears);

//   if (carePlanYears.length !== uniqueCarePlanYears.size) {
//     const error = new Error(
//       'Duplicate plan years found in CarePlans for the same participant'
//     );
//     error.name = 'ValidationError';
//     return next(error);
//   }

//   next();
// });

// // After the existing methods, add:
// ParticipantProfileSchema.methods.getCurrentDocumentHub = function () {
//   const currentDate = new Date();

//   const activeHub = this.documentHub.find(
//     (hub) =>
//       hub.planStatus === 'ACTIVE' &&
//       (!hub.planEndDate || hub.planEndDate > currentDate)
//   );

//   return activeHub || null;
// };

// // Method to check if plan year exists - KEEP (used in controller)
// ParticipantProfileSchema.methods.hasExistingPlanYear = function (planYear) {
//   return this.documentHub.some((hub) => hub.planYear === planYear);
// };

// // Enhanced method to add to ParticipantProfile schema
// ParticipantProfileSchema.methods.getActivePlanYear = function () {
//   const currentDate = new Date();

//   const activePlan = this.documentHub.find(
//     (hub) =>
//       hub.planStatus === 'ACTIVE' &&
//       (!hub.planEndDate || hub.planEndDate > currentDate)
//   );

//   return activePlan ? activePlan.planYear : null;
// };

// // Method to check if plan is expiring soon
// ParticipantProfileSchema.methods.isPlanExpiringSoon = function (
//   daysThreshold = 30
// ) {
//   const currentDate = new Date();
//   const thresholdDate = new Date(
//     currentDate.getTime() + daysThreshold * 24 * 60 * 60 * 1000
//   );

//   const activePlan = this.documentHub.find(
//     (hub) =>
//       hub.planStatus === 'ACTIVE' &&
//       (!hub.planEndDate || hub.planEndDate > currentDate)
//   );

//   if (!activePlan || !activePlan.planEndDate) {
//     return false;
//   }

//   return activePlan.planEndDate <= thresholdDate;
// };

// // Method to expire old plans
// ParticipantProfileSchema.methods.expireOldPlans = function () {
//   const currentDate = new Date();

//   this.documentHub.forEach((hub) => {
//     if (
//       hub.planStatus === 'ACTIVE' &&
//       hub.planEndDate &&
//       hub.planEndDate < currentDate
//     ) {
//       hub.planStatus = 'EXPIRED';
//     }
//   });

//   // Do the same for goals and carePlan
//   this.goals.forEach((goal) => {
//     if (
//       goal.planStatus === 'ACTIVE' &&
//       goal.planEndDate &&
//       goal.planEndDate < currentDate
//     ) {
//       goal.planStatus = 'EXPIRED';
//     }
//   });

//   this.carePlan.forEach((plan) => {
//     if (
//       plan.planStatus === 'ACTIVE' &&
//       plan.planEndDate &&
//       plan.planEndDate < currentDate
//     ) {
//       plan.planStatus = 'EXPIRED';
//     }
//   });
// };

// module.exports = mongoose.model('ParticipantProfile', ParticipantProfileSchema);
