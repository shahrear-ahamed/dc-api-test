// const mongoose = require('mongoose');
// const { Schema } = mongoose;
// const autopopulate = require('mongoose-autopopulate');

// // Common schemas
// const DocumentSchema = new Schema(
//   {
//     documentName: {
//       type: String,
//       required: [true, 'Document name is required'],
//       trim: true,
//     },
//     documentDescription: { type: String, trim: true, default: '' },
//     documentUrl: {
//       type: String,
//       required: [true, 'Document URL is required'],
//     },
//     documentType: {
//       type: String,
//       required: [true, 'Document type is required'],
//       enum: {
//         values: [
//           'PDF',
//           'JPG',
//           'JPEG',
//           'PNG',
//           'MP4',
//           'FIG',
//           'AEP',
//           'MP3',
//           'DOCX',
//         ],
//         message:
//           'Document type {VALUE} is not supported. Allowed types: PDF, JPG, JPEG, PNG, MP4, FIG, AEP, MP3, DOCX',
//       },
//       uppercase: true,
//     },
//     source: {
//       required: [true, 'Document source is required'],
//       type: String,
//       enum: {
//         values: ['Document', 'Onboard', 'Other', 'Notebook'],
//         message:
//           'Document source {VALUE} is not valid. Allowed sources: Document, Onboard, Other, Notebook',
//       },
//       default: 'Notebook',
//     },
//     size: {
//       type: Number,
//       required: [true, 'Document size is required'],
//       max: [20971520, 'Document size cannot exceed 20MB (20,971,520 bytes)'],
//       default: 0,
//     },
//     hasExpiry: { type: Boolean, default: false },
//     expiryDate: {
//       type: Date,
//       validate: {
//         validator: function (value) {
//           return !this.hasExpiry || (this.hasExpiry && value != null);
//         },
//         message: 'Expiry date is required when document has expiry enabled',
//       },
//     },
//     archived: { type: Boolean, default: false },
//     uploadTime: { type: Date, default: Date.now, immutable: true },
//     uploadedBy: {
//       type: Schema.Types.ObjectId,
//       ref: 'User',
//       autopopulate: { select: 'name avatar' },
//       required: [true, 'Uploader information is required'],
//     },
//   },
//   { timestamps: true, versionKey: false }
// );

// // Base Note Schema
// const BaseNoteSchema = new Schema(
//   {
//     participantId: {
//       type: Schema.Types.ObjectId,
//       ref: 'ParticipantProfile',
//       required: [true, 'Participant information is required'],
//     },
//     authorId: {
//       type: Schema.Types.ObjectId,
//       ref: 'User',
//       autopopulate: { select: 'name avatar' },
//       required: [true, 'Author information is required'],
//     },
//     addLookout: { type: Boolean, default: false },
//     pinNote: { type: Boolean, default: false },
//     shareNote: { type: Boolean, default: false },
//     details: { type: String, default: '' },

//     // Followups
//     isFollowUp: { type: Boolean, default: false },
//     followUps: {
//       type: Schema.Types.ObjectId,
//       ref: 'Ticket',
//       validate: {
//         validator: function (value) {
//           if (this.isFollowUp && !value) {
//             return false;
//           }
//           return true;
//         },
//         message:
//           'Follow-up ticket is required when this is marked as a follow-up note',
//       },
//     },

//     // Documents
//     saveOnDocumentHub: { type: Boolean, default: false },
//     documents: [DocumentSchema],
//     viewedBy: [
//       {
//         user: {
//           type: mongoose.Schema.Types.ObjectId,
//           ref: 'User',
//         },
//         viewedAt: {
//           type: Date,
//           default: Date.now,
//         },
//       },
//     ],
//   },
//   {
//     timestamps: true,
//     versionKey: false,
//     discriminatorKey: 'noteType', // This field will store the note type
//     collection: 'notebooks', // All documents will be stored in the same collection
//   }
// );

// DocumentSchema.plugin(autopopulate);
// BaseNoteSchema.plugin(autopopulate);

// // Create the base model
// const NoteBook = mongoose.model('NoteBook', BaseNoteSchema);

// // Shared schema for Change of Circumstances, Escalations, and Concerns Raised
// const SharedCircumstancesSchema = new Schema({
//   date: {
//     type: Date,
//     required: [true, 'Date is required for this note type'],
//   },
//   situations: [
//     {
//       type: String,
//       enum: {
//         values: [
//           'Hospitalisation',
//           'Eviction',
//           'Loss of Supports',
//           'Safety',
//           'Abuse',
//           'Distress',
//           'Missing',
//           'Financial',
//           'Self Harm',
//           'Funding Change',
//           'Health',
//           'Accommodation',
//           'Behaviours of Concerns',
//           'Medical',
//           'Injury',
//           'Others',
//         ],
//         message:
//           'Situation "{VALUE}" is not valid. Please select from the available options or use "Others"',
//       },
//     },
//   ],
//   otherSituations: [String],
//   descriptionOfSituation: {
//     type: String,
//     required: [true, 'Please provide a description of the situation'],
//   },
//   actionsTaken: String,
//   impactsSupport: { type: Boolean, default: false },
//   impactDetails: {
//     type: String,
//     validate: {
//       validator: function (value) {
//         if (this.impactsSupport && (!value || value.trim().length === 0)) {
//           return false;
//         }
//         return true;
//       },
//       message: 'Impact details are required when the situation impacts support',
//     },
//   },
//   supportTeamNotified: { type: Boolean, default: false },
//   notifiedStaffIds: {
//     type: [
//       {
//         type: Schema.Types.ObjectId,
//         ref: 'Profile',
//         autopopulate: { select: 'name avatar' },
//       },
//     ],
//     validate: {
//       validator: function (value) {
//         if (this.supportTeamNotified && (!value || value.length === 0)) {
//           return false;
//         }
//         return true;
//       },
//       message:
//         'At least one staff member must be selected when support team is notified',
//     },
//   },
// });

// SharedCircumstancesSchema.plugin(autopopulate);

// // Define discriminators for each note type
// const ShiftChangeNote = NoteBook.discriminator(
//   'Shifts Schedule Changes',
//   new Schema({
//     dateOfRequest: {
//       type: Date,
//       required: [true, 'Date of request is required for shift changes'],
//     },
//     requestedBy: {
//       type: String,
//       enum: {
//         values: ['Participant', 'Support Team', 'External'],
//         message:
//           'Requested by "{VALUE}" is not valid. Must be Participant, Support Team, or External',
//       },
//       required: [true, 'Please specify who requested the shift change'],
//     },
//     supportPersonId: {
//       type: Schema.Types.ObjectId,
//       ref: 'User',
//       autopopulate: { select: 'name avatar' },
//       validate: {
//         validator: function (value) {
//           if (this.requestedBy === 'Support Team' && !value) {
//             return false;
//           }
//           return true;
//         },
//         message:
//           'Support person must be selected when request is made by Support Team',
//       },
//     },
//     externalPersonDetails: {
//       type: String,
//       validate: {
//         validator: function (value) {
//           if (
//             this.requestedBy === 'External' &&
//             (!value || value.trim().length === 0)
//           ) {
//             return false;
//           }
//           return true;
//         },
//         message:
//           'External person details are required when request is made by external person',
//       },
//     },
//     typeOfChange: {
//       type: String,
//       enum: {
//         values: [
//           'Shift Addition',
//           'Shift Cancellation',
//           'Reschedule',
//           'Worker Change',
//           'Others',
//         ],
//         message:
//           'Type of change "{VALUE}" is not valid. Please select from available options',
//       },
//       required: [true, 'Please specify the type of shift change'],
//     },
//     shiftType: {
//       type: String,
//       enum: {
//         values: ['Recurring', 'Once off'],
//         message:
//           'Shift type "{VALUE}" is not valid. Must be either Recurring or Once off',
//       },
//     },
//     changeDetails: {
//       type: String,
//       validate: {
//         validator: function (value) {
//           if (
//             this.typeOfChange === 'Others' &&
//             (!value || value.trim().length === 0)
//           ) {
//             return false;
//           }
//           return true;
//         },
//         message: 'Change details are required when type of change is "Others"',
//       },
//     },
//   })
// );

// const FaceToFaceVisitNote = NoteBook.discriminator(
//   'Face-to-Face Visit',
//   new Schema({
//     dateOfVisit: {
//       type: Date,
//       required: [true, 'Date of visit is required'],
//     },
//     visitedAtHome: {
//       type: Boolean,
//       required: [true, "Please specify if the visit was at participant's home"],
//     },
//     location: {
//       type: String,
//       validate: {
//         validator: function (value) {
//           if (!this.visitedAtHome && (!value || value.trim().length === 0)) {
//             return false;
//           }
//           return true;
//         },
//         message: "Location is required when visit is not at participant's home",
//       },
//     },
//     participantAddress: String,
//     otherStaffPresent: { type: Boolean, default: false },
//     otherStaffIds: {
//       type: [
//         {
//           type: Schema.Types.ObjectId,
//           ref: 'User',
//           autopopulate: { select: 'name avatar' },
//         },
//       ],
//       validate: {
//         validator: function (value) {
//           if (this.otherStaffPresent && (!value || value.length === 0)) {
//             return false;
//           }
//           return true;
//         },
//         message:
//           'At least one staff member ID is required when other staff are present',
//       },
//     },
//     purpose: {
//       type: String,
//       enum: {
//         values: ['Routine', 'Escalation Follow up', 'Support Review', 'Other'],
//         message:
//           'Purpose "{VALUE}" is not valid. Please select from available options',
//       },
//       required: [true, 'Please specify the purpose of the visit'],
//     },
//     otherPurpose: {
//       type: String,
//       validate: {
//         validator: function (value) {
//           if (
//             this.purpose === 'Other' &&
//             (!value || value.trim().length === 0)
//           ) {
//             return false;
//           }
//           return true;
//         },
//         message: 'Other purpose details are required when purpose is "Other"',
//       },
//     },
//     visitNotes: String,
//     outcome: String,
//   })
// );

// const SupportTeamCommunicationNote = NoteBook.discriminator(
//   'Support Team Communication',
//   new Schema({
//     dateOfContact: {
//       type: Date,
//       required: [true, 'Date of contact is required'],
//     },
//     personContacted: {
//       type: String,
//       enum: {
//         values: ['Support Team', 'External'],
//         message:
//           'Person contacted "{VALUE}" is not valid. Must be Support Team or External',
//       },
//       required: [true, 'Please specify who was contacted'],
//     },
//     supportTeamMemberId: {
//       type: Schema.Types.ObjectId,
//       ref: 'User',
//       autopopulate: { select: 'name avatar' },
//       validate: {
//         validator: function (value) {
//           if (this.personContacted === 'Support Team' && !value) {
//             return false;
//           }
//           return true;
//         },
//         message:
//           'Support team member must be selected when contacting Support Team',
//       },
//     },
//     externalPersonDetails: {
//       type: String,
//       validate: {
//         validator: function (value) {
//           if (
//             this.personContacted === 'External' &&
//             (!value || value.trim().length === 0)
//           ) {
//             return false;
//           }
//           return true;
//         },
//         message:
//           'External person details are required when contacting external person',
//       },
//     },
//     modeOfContact: {
//       type: String,
//       enum: {
//         values: ['Phone', 'Email', 'In-Person', 'SMS', 'Other'],
//         message:
//           'Mode of contact "{VALUE}" is not valid. Please select from available options',
//       },
//       required: [true, 'Please specify the mode of contact'],
//     },
//     otherContactMode: {
//       type: String,
//       validate: {
//         validator: function (value) {
//           if (
//             this.modeOfContact === 'Other' &&
//             (!value || value.trim().length === 0)
//           ) {
//             return false;
//           }
//           return true;
//         },
//         message: 'Other contact mode details are required when mode is "Other"',
//       },
//     },
//     summaryOfDiscussion: String,
//   })
// );

// // Three note types that share the same schema structure
// const ChangeOfCircumstancesNote = NoteBook.discriminator(
//   'Change of Circumstances',
//   SharedCircumstancesSchema
// );

// const EscalationsNote = NoteBook.discriminator(
//   'Escalations',
//   SharedCircumstancesSchema
// );

// const ConcernsRaisedNote = NoteBook.discriminator(
//   'Concerns Raised',
//   SharedCircumstancesSchema
// );

// const GeneralNote = NoteBook.discriminator(
//   'General Notes',
//   new Schema({
//     date: {
//       type: Date,
//       required: [true, 'Date is required for general notes'],
//     },
//     noteCategory: {
//       type: String,
//       enum: {
//         values: ['Update', 'Observation', 'Clarification', 'Check-in', 'Other'],
//         message:
//           'Note category "{VALUE}" is not valid. Please select from available options',
//       },
//       required: [true, 'Please select a note category'],
//     },
//     otherCategory: {
//       type: String,
//       validate: {
//         validator: function (value) {
//           if (
//             this.noteCategory === 'Other' &&
//             (!value || value.trim().length === 0)
//           ) {
//             return false;
//           }
//           return true;
//         },
//         message: 'Other category details are required when category is "Other"',
//       },
//     },
//     noteDetails: String,
//   })
// );

// const HandoverNote = NoteBook.discriminator(
//   'Handover Notes',
//   new Schema({
//     date: {
//       type: Date,
//       required: [true, 'Date is required for handover notes'],
//     },
//     fromStaffId: {
//       type: Schema.Types.ObjectId,
//       ref: 'User',
//       autopopulate: { select: 'name avatar' },
//       required: [
//         true,
//         'Please select the staff member who is handing over responsibilities',
//       ],
//     },
//     toStaffId: {
//       type: Schema.Types.ObjectId,
//       ref: 'User',
//       autopopulate: { select: 'name avatar' },
//       required: [
//         true,
//         'Please select the staff member who will receive the handover',
//       ],
//     },
//     checklist: {
//       participantNotified: { type: Boolean, default: false },
//       supportTeamNotified: { type: Boolean, default: false },
//       carePlanOverviewCompleted: { type: Boolean, default: false },
//       goalPlanOverviewCompleted: { type: Boolean, default: false },
//       risksDiscussed: { type: Boolean, default: false },
//     },
//     discussionPoints: {
//       type: String,
//       validate: {
//         validator: function (value) {
//           if (
//             this.checklist?.risksDiscussed &&
//             (!value || value.trim().length === 0)
//           ) {
//             return false;
//           }
//           return true;
//         },
//         message:
//           'Discussion points are required when risks have been discussed',
//       },
//     },
//   })
// );

// // Add pre-validation for HandoverNote to prevent same staff member
// HandoverNote.schema.pre('validate', function () {
//   if (
//     this.fromStaffId &&
//     this.toStaffId &&
//     this.fromStaffId.equals(this.toStaffId)
//   ) {
//     this.invalidate(
//       'toStaffId',
//       'From Staff and To Staff cannot be the same person'
//     );
//   }
// });

// const CareTeamNote = NoteBook.discriminator(
//   'Care Team Notes',
//   new Schema({
//     date: {
//       type: Date,
//       required: [true, 'Date is required for care team notes'],
//     },
//     attendeeIds: {
//       type: [
//         {
//           type: Schema.Types.ObjectId,
//           ref: 'Profile',
//         },
//       ],
//       validate: {
//         validator: (value) => value && value.length > 0,
//         message: 'At least one attendee must be selected for care team notes',
//       },
//     },
//     externalAttendeesPresent: { type: Boolean, default: false },
//     externalAttendeeDetails: {
//       type: String,
//       validate: {
//         validator: function (value) {
//           if (
//             this.externalAttendeesPresent &&
//             (!value || value.trim().length === 0)
//           ) {
//             return false;
//           }
//           return true;
//         },
//         message:
//           'External attendee details are required when external attendees are present',
//       },
//     },
//     discussionPoints: String,
//   })
// );

// const ActivityNote = NoteBook.discriminator(
//   'Activity Notes',
//   new Schema({
//     date: {
//       type: Date,
//       required: [true, 'Date is required for activity notes'],
//     },
//     activityType: {
//       type: String,
//       enum: {
//         values: ['Group Activity', 'Day Activity'],
//         message:
//           'Activity type "{VALUE}" is not valid. Must be Group Activity or Day Activity',
//       },
//       required: [true, 'Please specify the activity type'],
//     },
//     groupActivityId: {
//       type: Schema.Types.ObjectId,
//       ref: 'Event',
//       validate: {
//         validator: function (value) {
//           if (this.activityType === 'Group Activity' && !value) {
//             return false;
//           }
//           return true;
//         },
//         message:
//           'Group activity must be selected when activity type is "Group Activity"',
//       },
//     },
//     purchasesMade: { type: Boolean, default: false },
//     purchaseAmount: {
//       type: Number,
//       min: [0, 'Purchase amount cannot be negative'],
//       validate: {
//         validator: function (value) {
//           if (this.purchasesMade && (value === null || value === undefined)) {
//             return false;
//           }
//           return true;
//         },
//         message: 'Purchase amount is required when purchases were made',
//       },
//     },
//     durationOfActivity: {
//       type: Number,
//       min: [1, 'Activity duration must be at least 1 minute'],
//     },
//     activityDetails: String,
//   })
// );

// module.exports = {
//   NoteBook,
//   ShiftChangeNote,
//   FaceToFaceVisitNote,
//   SupportTeamCommunicationNote,
//   ChangeOfCircumstancesNote,
//   EscalationsNote,
//   ConcernsRaisedNote,
//   GeneralNote,
//   HandoverNote,
//   CareTeamNote,
//   ActivityNote,
// };
