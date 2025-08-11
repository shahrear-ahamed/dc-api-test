const mongoose = require("mongoose");

const PdfDocumentSchema = new mongoose.Schema(
	{
		userId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			required: true
		},
		filename: {
			type: String,
			required: true
		},
		originalName: {
			type: String,
			required: true
		},
		fileUrl: {
			type: String,
			required: true
		},
		fileSize: {
			type: Number,
			required: true
		},
		totalPages: {
			type: Number,
			required: true
		},
		processedAt: {
			type: Date,
			default: Date.now
		},
		pineconeNamespace: {
			type: String,
			required: true,
			unique: true
		},
		vectorCount: {
			type: Number,
			default: 0
		},
		processingStatus: {
			type: String,
			enum: ["processing", "completed", "failed"],
			default: "processing"
		}
	},
	{
		timestamps: true,
		versionKey: false
	}
);

module.exports = mongoose.model("PdfDocument", PdfDocumentSchema);
