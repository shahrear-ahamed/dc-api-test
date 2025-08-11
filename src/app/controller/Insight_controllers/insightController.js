const Insight = require("../../model/Insights/Insight");
var nodemailer = require("nodemailer");
const hasRequiredAccess = require("../../../utils/userPermission");

const transporter = nodemailer.createTransport({
	service: "gmail",
	auth: {
		user: process.env.GMAIL_USER_ACCOUNT,
		pass: process.env.GMAIL_USER_PASSWORD
	}
});

const getAllInsights = async (req, res) => {
	const { associatedDepartment, userId } = req.query;
	const { permissionLevel } = await hasRequiredAccess(userId, associatedDepartment);

	try {
		let filter = { associatedDepartment };

		if (associatedDepartment === "default-route") {
			filter = {};
		} else if (associatedDepartment === "direct-support") {
			filter = {
				$or: [
					{ associatedDepartment: "direct-support" },
					{ associatedDepartment: { $exists: false } } // No associatedDepartment
				]
			};
		} else {
			filter = { associatedDepartment };
		}

		// Additional filtering based on permission level
		if (permissionLevel !== "Global Admin" && permissionLevel !== "Admin") {
			filter.assignedTo = { $elemMatch: { _id: userId } };
		}

		const insights = await Insight.find(filter)
			.sort({ _id: -1 })
			.populate("assignedTo", "_id name email department avatar");

		res.status(200).json(insights);
	} catch (error) {
		console.error(error);
		res.status(500).json({ message: "Error fetching insights", error: error.message });
	}
};

const getInsightById = async (req, res) => {
	try {
		const { id } = req.params;

		if (!id) {
			return res.status(400).json({ message: "Insight ID is required" });
		}

		const insight = await Insight.findById(id).populate(
			"assignedTo",
			"_id name email avatar department"
		);

		if (!insight) {
			return res.status(404).json({ message: "No insight found" });
		}

		res.status(200).json(insight);
		console.log("Insight fetched successfully for id", id);
	} catch (err) {
		console.error("Error fetching insight by ID:", err);
		res.status(500).json({ message: "Error fetching Insight data", error: err.message });
	}
};

const createNewInsight = async (req, res) => {
	try {
		const insight = await Insight.create(req.body);
		res.status(201).json(insight);
	} catch (error) {
		console.log(error);
		res.status(500).json({ message: "Error creating insight", error: error.message });
	}
};

// Function to add reply to a comment
const addReply = async (comments, comment_id, reply, department, insightId) => {
	for (const comment of comments) {
		if (comment.comment_id === comment_id) {
			// Add the reply to the comment
			comment.replies.push({
				comment_id: Date.now(), // Generate unique ID for reply
				time: new Date().toLocaleString(),
				...reply // Spread the reply data
			});

			// Prepare email recipients, including comment.email, excluding reply.email
			const emailRecipients = [
				comment.email,
				...comment.mentions
					.filter((mention) => mention.email !== reply.email)
					.map((mention) => mention.email)
			];

			// Remove duplicates from the recipients array
			const uniqueRecipients = [...new Set(emailRecipients)];

			// Send email notifications
			if (uniqueRecipients.length > 0) {
				const emailPromises = uniqueRecipients.map((recipient) => {
					const mailOptions = {
						from: process.env.GMAIL_USER_ACCOUNT,
						to: recipient,
						subject: "You've received a reply on a comment in an insight",
						html: `
                            <div style="font-family: Arial, sans-serif; padding: 20px; line-height: 1.6;">
                                <h2 style="color: #4CAF50;">New Reply Notification</h2>
                                <p><strong>${reply.name}</strong> replied:</p>
                                <blockquote style="background: #f9f9f9; padding: 15px; border-left: 4px solid #4CAF50; margin: 10px 0;">
                                    ${reply.comment}
                                </blockquote>
                                <p>On the following comment:</p>
                                <blockquote style="background: #f1f1f1; padding: 15px; border-left: 4px solid #2196F3; margin: 10px 0;">
                                    ${comment.comment}
                                </blockquote>
                                <p>View the details <a href="${process.env.DECENT_CARE_PORTAL_URL}/${department}/insight/${insightId}" style="color: #4CAF50; text-decoration: none;">here</a>.</p>
                            </div>
                        `
					};
					return transporter.sendMail(mailOptions);
				});

				// Wait for all emails to be sent
				await Promise.all(emailPromises);
			}
		} else if (comment.replies && comment.replies.length > 0) {
			// Recursively check for replies if this comment has any
			await addReply(comment.replies, comment_id, reply, department, insightId);
		}
	}
};

const updateInsight = async (req, res) => {
	try {
		const { id } = req.params;
		if (!id) {
			return res.status(400).json({ message: "Insight Id required to update" });
		}
		const { updateType } = req.body;

		if (!updateType) {
			return res.status(400).json({ message: "updateType required to update" });
		}

		if (updateType === "reassign") {
			const { assignedTo } = req.body;
			if (!assignedTo) {
				return res.status(400).json({ message: "assignedTo required to update" });
			}
			const insight = await Insight.findById(id);

			if (!insight) {
				return res.status(404).json({ message: "Insight not found" });
			}

			insight.assignedTo = assignedTo;

			const updatedInsight = await insight.save();
			res.status(200).json(updatedInsight);
			console.log(`Insight updated: ${updatedInsight._id}`);
		} else if (updateType === "closeInsight") {
			const { status, closedOn } = req.body;
			if (!status) {
				return res.status(400).json({ message: "status required to update" });
			}
			const insight = await Insight.findById(id);
			insight.status = status;
			insight.closedOn = closedOn;
			const updatedInsight = await insight.save();
			res.status(200).json(updatedInsight);
			console.log(`Insight updated: ${updatedInsight._id}`);
		}

		// Update Insight resolve
		else if (updateType === "resolve") {
			const { dateResolved, outcome, resolvedBy } = req.body;
			if (!dateResolved || !outcome || !resolvedBy) {
				return res.status(400).json({
					message: "dateResolved, outcome, resolvedBy required to update"
				});
			}
			const insight = await Insight.findById(id);

			if (!insight) {
				return res.status(404).json({ message: "Insight not found" });
			}

			insight.dateResolved = dateResolved;
			insight.outcome = outcome;
			insight.resolvedBy = resolvedBy;

			const updatedInsight = await insight.save();
			res.status(200).json(updatedInsight);
			console.log(`Insight updated: ${updatedInsight._id}`);
		} else if (updateType === "dueDateConfirmation") {
			const { canCompleteWithRequestedTime, dueDate, dueDateConfirmedBy } = req.body;
			if (!dueDate && !dueDateConfirmedBy) {
				return res.status(400).json({ message: "Due date is required to update" });
			}
			const insight = await Insight.findById(id);

			if (!insight) {
				return res.status(404).json({ message: "Insight not found" });
			}

			insight.dueDate = dueDate;
			insight.dueDateConfirmedBy = dueDateConfirmedBy;
			insight.canCompleteWithRequestedTime = canCompleteWithRequestedTime;

			const updatedInsight = await insight.save();
			res.status(200).json(updatedInsight);
			console.log(`Insight updated: ${updatedInsight._id}`);
		} else if (updateType === "addComment") {
			console.log("addComment");
			const { comment, insightId, department, title } = req.body;
			if (!comment || !insightId || !department || !title) {
				return res.status(400).json({
					message: "Comment, department, title, and insightId are required to update"
				});
			}

			const insight = await Insight.findById(id);
			if (!insight) {
				return res.status(404).json({ message: "Insight not found" });
			}

			const commentId = Date.now();
			const time = new Date().toLocaleString();

			// Push the comment into participant's comments
			insight.comments.push({
				...comment,
				comment_id: commentId,
				time,
				replies: [],
				mentions: comment.mentions || []
			});

			console.log(insight?.comments);

			// Save the updated insight document
			await insight.save();

			// Send email notifications to mentioned users
			if (comment.mentions && comment.mentions.length > 0) {
				const emailPromises = comment.mentions.map((mention) => {
					const mailOptions = {
						from: process.env.GMAIL_USER_ACCOUNT,
						to: mention.email,
						subject: "You have been mentioned in a comment of an insight",
						html: `
                        <div style="font-family: Arial, sans-serif; padding: 20px; line-height: 1.6;">
                            <h2 style="color: #4CAF50;">You've been mentioned in the insight "${title}"!</h2>
                            <p><strong>${comment.name}</strong> mentioned you in a comment:</p>
                            <blockquote style="background: #f9f9f9; padding: 15px; border-left: 4px solid #4CAF50; margin: 10px 0;">
                            ${comment.comment}
                            </blockquote>
                            <p>View the details <a href="${process.env.DECENT_CARE_PORTAL_URL}/${department}/insight/${insightId}" style="color: #4CAF50; text-decoration: none;">here</a>.</p>
                        </div>
                        `
					};
					return transporter.sendMail(mailOptions);
				});

				// Wait for all emails to be sent
				try {
					await Promise.all(emailPromises);
				} catch (emailError) {
					console.error("Error sending emails:", emailError);
				}
			}

			// Send success response
			res.status(200).json({ message: "Comment added successfully", insight });
		}

		// Function to add reply to a comment
		else if (updateType === "addReply") {
			const { comment_id, reply, insightId, department } = req.body;

			if (!comment_id || !reply || !insightId) {
				return res.status(400).json({
					message: "CommentId, reply, and insightId are required to update"
				});
			}

			const insight = await Insight.findById(id);
			if (!insight) {
				return res.status(404).json({ message: "Insight not found" });
			}

			// Add the reply and send emails
			await addReply(insight.comments, comment_id, reply, department, insightId);

			// Save the updated insight document
			await insight.save();

			// Send success response
			res.status(200).json({ message: "Reply added successfully", insight });
		}
	} catch (error) {
		console.log(error);
		res.status(500).json({ message: "Error updating insight", error: error.message });
	}
};

module.exports = {
	getAllInsights,
	getInsightById,
	createNewInsight,
	updateInsight
};
