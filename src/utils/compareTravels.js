export const normalize = (val = "") => val.trim().toLowerCase().replace(/\s+/g, " ");

const fullParticipantName = (user) => {
	const name = `${user?.participantId?.participantInformation?.firstName} ${user?.participantId?.participantInformation?.lastName} ${user?.participantId?.participantInformation?.preferredName}`;

	return name.trim();
};

export const isRecordMatch = (staffRecord, providerRecord) => {
	const dateMatch =
		new Date(providerRecord.dateOfService).toISOString().slice(0, 10) ===
		new Date(staffRecord.dateOfService).toISOString().slice(0, 10);
	const nameMatch = normalize(providerRecord.staffName) === normalize(staffRecord.userId?.name);
	const participantName =
		normalize(providerRecord.clientName) === normalize(fullParticipantName(staffRecord));

	return dateMatch && nameMatch && participantName;
};

export const createMismatchRecord = (staffRecord, providerRecord) => ({
	mismatchKey: `${staffRecord._id}-${providerRecord._id}`,
	participantName: providerRecord.clientName,
	staffName: providerRecord.staffName,
	serviceName: providerRecord.ServiceName,
	week: providerRecord.week,
	dateOfService: staffRecord.dateOfService,
	staffTraveled: staffRecord.Quantity,
	providerTraveled: providerRecord.Quantity,
	NDIS: staffRecord.NDIS,
	signature: staffRecord.signature
});

export const createMissingRecord = (record, type) => {
	const baseRecord = {
		mismatchKey: type,
		participantName: type === "staffTravel" ? fullParticipantName(record) : record.clientName,
		staffName: type === "staffTravel" ? record.userId?.name : record.staffName,
		serviceName: type === "staffTravel" ? null : record.ServiceName,
		week: type === "staffTravel" ? null : record.week,
		dateOfService: record.dateOfService,
		staffTraveled: type === "staffTravel" ? record.Quantity : null,
		providerTraveled: type === "providerTravel" ? record.Quantity : null,
		NDIS: record.NDIS,
		signature: type === "staffTravel" ? record.signature : null
	};

	return baseRecord;
};
