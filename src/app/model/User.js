// const mongoose = require('mongoose');

// const Schema = mongoose.Schema;

// const userSchema = new Schema(
//   {
//     name: {
//       type: String,
//       required: true,
//     },
//     email: {
//       type: String,
//       unique: true,
//       required: true,
//     },
//     avatar: { type: String },
//     department: [
//       {
//         type: String,
//         require: true,
//       },
//     ],
//     position: {
//       type: String,
//     },
//     employeeId: {
//       type: String,
//       require: true,
//     },
//     reportingManager: {
//       type: String,
//       require: true,
//     },
//     permissionLevel: {
//       type: String,
//       enum: ['Admin', 'Global Admin', 'None'],
//       required: true,
//     },
//     password: {
//       type: String,
//       required: true,
//     },
//     access: [
//       {
//         type: String,
//         required: true,
//       },
//     ],
//     isStaff: {
//       type: Boolean,
//       default: false,
//     },
//   },
//   {
//     timestamps: true,
//     versionKey: false,
//   }
// );

// module.exports = mongoose.model('User', userSchema);
