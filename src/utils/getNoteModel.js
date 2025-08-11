const {
	ShiftChangeNote,
	FaceToFaceVisitNote,
	SupportTeamCommunicationNote,
	ChangeOfCircumstancesNote,
	GeneralNote,
	HandoverNote,
	CareTeamNote,
	ActivityNote,
	EscalationsNote,
	ConcernsRaisedNote
} = require("@src/app/modules/v1/notebook/notebook.model");

// Helper function to get the correct model based on note type
const getNoteModel = (noteType) => {
	const models = {
		"shifts-schedule-changes": ShiftChangeNote,
		"face-to-face-visit": FaceToFaceVisitNote,
		"support-team-communications": SupportTeamCommunicationNote,
		"critical-changes-in-circumstances": ChangeOfCircumstancesNote,
		"general-notes": GeneralNote,
		"handover-notes": HandoverNote,
		"care-team-notes": CareTeamNote,
		"activity-notes": ActivityNote,
		"change-of-circumstances": ChangeOfCircumstancesNote,
		escalations: EscalationsNote,
		"concerns-raised": ConcernsRaisedNote
	};
	return models[noteType] || undefined;
};

module.exports = getNoteModel;
