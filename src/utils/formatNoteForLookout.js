export const formatNoteForLookout = (note, noteType) => {
	const baseInfo = `
Note Type: ${noteType}
Author: ${note.authorId?.name || "Unknown"}
Created: ${new Date(note.createdAt).toLocaleString()}
${note.details ? `Details: ${note.details}` : ""}
`;

	let specificContent = "";

	switch (noteType) {
		case "Shifts Schedule Changes":
			specificContent = `
Date of Request: ${note.dateOfRequest ? new Date(note.dateOfRequest).toLocaleDateString() : "N/A"}
Requested By: ${note.requestedBy || "N/A"}
Type of Change: ${note.typeOfChange || "N/A"}
${note.shiftType ? `Shift Type: ${note.shiftType}` : ""}
${note.changeDetails ? `Change Details: ${note.changeDetails}` : ""}
`;
			break;

		case "Face-to-Face Visit":
			specificContent = `
Date of Visit: ${note.dateOfVisit ? new Date(note.dateOfVisit).toLocaleDateString() : "N/A"}
Visited at Home: ${note.visitedAtHome ? "Yes" : "No"}
${note.location ? `Location: ${note.location}` : ""}
Purpose: ${note.purpose || "N/A"}
${note.otherPurpose ? `Other Purpose: ${note.otherPurpose}` : ""}
${note.visitNotes ? `Visit Notes: ${note.visitNotes}` : ""}
${note.outcome ? `Outcome: ${note.outcome}` : ""}
`;
			break;

		case "Support Team Communication":
			specificContent = `
Date of Contact: ${note.dateOfContact ? new Date(note.dateOfContact).toLocaleDateString() : "N/A"}
Person Contacted: ${note.personContacted || "N/A"}
${note.externalPersonDetails ? `External Person: ${note.externalPersonDetails}` : ""}
Mode of Contact: ${note.modeOfContact || "N/A"}
${note.otherContactMode ? `Other Contact Mode: ${note.otherContactMode}` : ""}
${note.summaryOfDiscussion ? `Summary: ${note.summaryOfDiscussion}` : ""}
`;
			break;

		case "Change of Circumstances":
		case "Escalations":
		case "Concerns Raised":
			specificContent = `
Date: ${note.date ? new Date(note.date).toLocaleDateString() : "N/A"}
${note.situations.length ? `Situations: ${note.situations.join(", ")}` : ""}
${note.otherSituations.length ? `Other Situations: ${note.otherSituations.join(", ")}` : ""}
${note.descriptionOfSituation ? `Description: ${note.descriptionOfSituation}` : ""}
${note.actionsTaken ? `Actions Taken: ${note.actionsTaken}` : ""}
Impacts Support: ${note.impactsSupport ? "Yes" : "No"}
${note.impactDetails ? `Impact Details: ${note.impactDetails}` : ""}
Support Team Notified: ${note.supportTeamNotified ? "Yes" : "No"}
`;
			break;

		case "General Notes":
			specificContent = `
Date: ${note.date ? new Date(note.date).toLocaleDateString() : "N/A"}
Category: ${note.noteCategory || "N/A"}
${note.otherCategory ? `Other Category: ${note.otherCategory}` : ""}
${note.noteDetails ? `Note Details: ${note.noteDetails}` : ""}
`;
			break;

		case "Handover Notes":
			specificContent = `
Date: ${note.date ? new Date(note.date).toLocaleDateString() : "N/A"}
Checklist Status:
- Participant Notified: ${note.checklist?.participantNotified ? "Yes" : "No"}
- Support Team Notified: ${note.checklist?.supportTeamNotified ? "Yes" : "No"}
- Care Plan Overview: ${note.checklist?.carePlanOverviewCompleted ? "Yes" : "No"}
- Goal Plan Overview: ${note.checklist?.goalPlanOverviewCompleted ? "Yes" : "No"}
- Risks Discussed: ${note.checklist?.risksDiscussed ? "Yes" : "No"}
${note.discussionPoints ? `Discussion Points: ${note.discussionPoints}` : ""}
`;
			break;

		case "Care Team Notes":
			specificContent = `
Date: ${note.date ? new Date(note.date).toLocaleDateString() : "N/A"}
External Attendees Present: ${note.externalAttendeesPresent ? "Yes" : "No"}
${note.externalAttendeeDetails ? `External Attendees: ${note.externalAttendeeDetails}` : ""}
${note.discussionPoints ? `Discussion Points: ${note.discussionPoints}` : ""}
`;
			break;

		case "Activity Notes":
			specificContent = `
Date: ${note.date ? new Date(note.date).toLocaleDateString() : "N/A"}
Activity Type: ${note.activityType || "N/A"}
Purchases Made: ${note.purchasesMade ? "Yes" : "No"}
${note.purchaseAmount ? `Purchase Amount: $${note.purchaseAmount}` : ""}
${note.durationOfActivity ? `Duration: ${note.durationOfActivity} minutes` : ""}
${note.activityDetails ? `Activity Details: ${note.activityDetails}` : ""}
`;
			break;

		default:
			specificContent = `
General Note Content:
${JSON.stringify(note.toObject(), null, 2)}
`;
			break;
	}

	// Add follow-up information if present
	let followUpContent = "";
	if (note.isFollowUp && note.followUps && note.followUps.length > 0) {
		followUpContent = `
Follow-ups:
${note.followUps
	.map(
		(followUp, index) => `
  ${index + 1}. ${followUp.followUp}
     Due: ${new Date(followUp.dueDate).toLocaleDateString()}
     Status: ${followUp.status}
     Priority: ${followUp.priority}
     ${followUp.details ? `Details: ${followUp.details}` : ""}
`
	)
	.join("")}
`;
	}

	// Add document information if present
	let documentContent = "";
	if (note.documents && note.documents.length > 0) {
		documentContent = `
Attached Documents:
${note.documents
	.map(
		(doc, index) => `
  ${index + 1}. ${doc.documentName} (${doc.documentType})
     ${doc.documentDescription ? `Description: ${doc.documentDescription}` : ""}
     Size: ${(doc.size / 1024).toFixed(2)} KB
`
	)
	.join("")}
`;
	}

	return `${baseInfo}${specificContent}${followUpContent}${documentContent}`.trim();
};
