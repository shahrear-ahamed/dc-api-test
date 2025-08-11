const Event = require("./event.model");
const DetailedMember = require("../detailed-member/detailed-member.model");

const getAllEvents = async (_req, res) => {
	try {
		const sortOrder = { _id: -1 }; // Sort by _id in descending order
		const events = await Event.find().sort(sortOrder);
		res.status(200).json(events);
	} catch (err) {
		res.status(500).json({ message: "Error fetching events", error: err.message });
	}
};

const createEvent = async (req, res) => {
	try {
		const { eventName, budget, type, startDate, endDate, duration, eventDescription, eventPlan } =
			req.body;

		// Validate required fields
		if (!eventName || !type || !startDate || !duration) {
			return res.status(400).json({
				message: "Event name, type, start date, and event duration are required"
			});
		}

		// Validate startDate and endDate
		if (Number.isNaN(Date.parse(startDate))) {
			return res.status(400).json({
				message: "Invalid start date format"
			});
		}

		if (endDate && Number.isNaN(Date.parse(endDate))) {
			return res.status(400).json({
				message: "Invalid end date format"
			});
		}

		// Perform noOfRequiredParticipants calculation
		const hourlyRate = Number(process.env.HOURLY_RATE) || 67.56;
		const perParticipantCost = hourlyRate * duration;

		let noOfRequiredParticipants = 10; // Default minimum participants
		if (budget) {
			noOfRequiredParticipants = Math.max(
				Math.ceil(budget / perParticipantCost),
				noOfRequiredParticipants
			);
		}

		// Prepare event data
		const eventData = {
			eventName,
			budget,
			type,
			startDate,
			endDate,
			duration,
			eventDescription,
			eventPlan,
			noOfRequiredParticipants
		};

		// Create the event
		const event = await Event.create(eventData);

		res.status(201).json(event); // Use 201 for resource creation
		console.log("Event created successfully");
	} catch (err) {
		console.error("Error creating event:", err); // Log the error for debugging
		res.status(500).json({
			message: "Internal Server Error",
			error: err.message
		});
	}
};

const getEventById = async (req, res) => {
	try {
		const event = await Event.findById(req.params.id);
		console.log("Event fetched successfully");
		res.status(200).json(event);
	} catch (err) {
		res.status(500).json({ message: "Error fetching event", error: err.message });
	}
};

const updateEvent = async (req, res) => {
	try {
		const { id } = req.params;
		const { type } = req.body;

		if (!id || !type) {
			return res.status(400).json({ message: "Event id and type are required" });
		}

		const event = await Event.findById(id);
		if (!event) {
			return res.status(404).json({ message: "Event not found" });
		}

		const handlers = {
			addItem: handleAddItem,
			addParticipantsIds: handleAddParticipants,
			editDetails: handleEditDetails,
			deleteEventItem: handleDeleteEventItem,
			addEventTask: handleAddEventTask,
			updateEventTask: handleUpdateEventTask,
			updateEventItem: handleUpdateEventItem,
			markEventAsCompleted: handleMarkEventAsCompleted,
			updateParticipantAttendance: handleUpdateParticipantAttendance
		};

		const handler = handlers[type];
		if (!handler) {
			return res.status(400).json({ message: "Invalid type" });
		}

		return await handler(req, res, event);
	} catch (err) {
		res.status(500).json({ message: "Error updating event", error: err.message });
	}
};

// Handler functions for updateEvent
const handleAddItem = async (req, res, event) => {
	try {
		const { itemType, description, cost } = req.body;
		if (!itemType || !description || cost === undefined) {
			return res.status(400).json({ message: "Item type, description and cost are required" });
		}

		event.items = event.items || [];
		event.items.push({ itemType, description, cost });

		const updatedEvent = await event.save();
		return res.status(200).json(updatedEvent);
	} catch (err) {
		return res.status(500).json({ message: "Error adding item", error: err.message });
	}
};

const handleAddParticipants = async (req, res, event) => {
	try {
		const { participantsIds, participantAttendance } = req.body;
		if (!participantsIds || !Array.isArray(participantsIds)) {
			return res.status(400).json({ message: "Participant IDs array is required" });
		}

		event.participantsIds = participantsIds;
		event.participantAttendance = participantAttendance;

		const updatedEvent = await event.save();
		return res.status(200).json(updatedEvent);
	} catch (err) {
		return res.status(500).json({ message: "Error adding participants", error: err.message });
	}
};

const handleEditDetails = async (req, res, event) => {
	try {
		const { eventName, budget, startDate, endDate, duration, eventDescription, eventPlan } =
			req.body;

		// Update only the provided fields
		if (eventName) event.eventName = eventName;
		if (budget) {
			event.budget = budget;
			// Recalculate required participants if budget changes
			const hourlyRate = process.env.HOURLY_RATE || 67.56;
			const perParticipantCost = hourlyRate * event.duration;
			const requiredParticipants = Math.ceil(budget / perParticipantCost);
			event.noOfRequiredParticipants = Math.max(requiredParticipants, 10);
		}
		if (startDate) event.startDate = startDate;
		if (endDate) event.endDate = endDate;
		if (duration) event.duration = duration;
		if (eventDescription) event.eventDescription = eventDescription;
		if (eventPlan) event.eventPlan = eventPlan;

		const updatedEvent = await event.save();
		return res.status(200).json(updatedEvent);
	} catch (err) {
		return res.status(500).json({ message: "Error updating event details", error: err.message });
	}
};

const handleDeleteEventItem = async (req, res, event) => {
	try {
		const { itemId } = req.body;
		if (!itemId) {
			return res.status(400).json({ message: "Item ID is required" });
		}

		event.items = event.items.filter((item) => item._id.toString() !== itemId);

		const updatedEvent = await event.save();
		return res.status(200).json(updatedEvent);
	} catch (err) {
		return res.status(500).json({ message: "Error deleting event item", error: err.message });
	}
};

const handleAddEventTask = async (req, res, event) => {
	try {
		const { taskDetails, dueDate } = req.body;
		if (!taskDetails || !dueDate) {
			return res.status(400).json({ message: "Task details and due date are required" });
		}

		event.tasks = event.tasks || [];
		event.tasks.push({
			taskDetails,
			dueDate,
			taskStatus: "Not Started"
		});

		const updatedEvent = await event.save();
		return res.status(200).json(updatedEvent);
	} catch (err) {
		return res.status(500).json({ message: "Error adding event task", error: err.message });
	}
};

const handleUpdateEventTask = async (req, res, event) => {
	try {
		const { taskId, taskDetails, taskStatus, dueDate, completedOn } = req.body;
		if (!taskId || !taskDetails || !taskStatus || !dueDate) {
			return res.status(400).json({
				message: "Task ID, details, status and due date are required"
			});
		}

		const taskIndex = event.tasks.findIndex((task) => task._id.toString() === taskId);
		if (taskIndex === -1) {
			return res.status(404).json({ message: "Task not found" });
		}

		event.tasks[taskIndex] = {
			...event.tasks[taskIndex],
			taskDetails,
			taskStatus,
			dueDate,
			completedOn
		};

		const updatedEvent = await event.save();
		return res.status(200).json(updatedEvent);
	} catch (err) {
		return res.status(500).json({ message: "Error updating event task", error: err.message });
	}
};

const handleUpdateEventItem = async (req, res, event) => {
	try {
		const { itemId, itemType, description, cost } = req.body;
		if (!itemId || !itemType || !description || cost === undefined) {
			return res.status(400).json({
				message: "Item ID, item type, description and cost are required"
			});
		}

		const itemIndex = event.items.findIndex((item) => item._id.toString() === itemId);
		if (itemIndex === -1) {
			return res.status(404).json({ message: "Item not found" });
		}

		event.items[itemIndex] = { itemType, description, cost };

		const updatedEvent = await event.save();
		return res.status(200).json(updatedEvent);
	} catch (err) {
		return res.status(500).json({ message: "Error updating event item", error: err.message });
	}
};

const handleUpdateParticipantAttendance = async (req, res, event) => {
	try {
		const { participantId, attendance, attendedHours } = req.body;

		// Validate inputs
		if (!participantId || attendance === undefined) {
			return res.status(400).json({ message: "Participant ID and attendance are required" });
		}

		// Validate attendance value matches enum
		if (!["Attended", "Not Attended"].includes(attendance)) {
			return res.status(400).json({
				message: "Attendance must be either 'Attended' or 'Not Attended'"
			});
		}

		// Validate attendedHours when attendance is 'Attended'
		if (attendance === "Attended" && !attendedHours) {
			return res.status(400).json({
				message: "Attended hours are required when attendance is 'Attended'"
			});
		}

		// Find member first to ensure they exist
		const member = await DetailedMember.findById(participantId);
		if (!member) {
			return res.status(404).json({ message: `No member found with member id: ${participantId}` });
		}

		// Create attendance data
		const attendanceData = {
			attendance,
			...(attendance === "Attended" && { attendedHours })
		};

		// Update event attendance
		event.participantAttendance = {
			...event.participantAttendance,
			[participantId]: attendanceData
		};

		// Update member's events array
		const eventData = {
			eventId: event._id.toString(),
			eventName: event.eventName,
			eventType: event.type,
			eventStartDate: event.startDate,
			eventEndDate: event.endDate,
			attendance: attendance,
			...(attendance === "Attended" && { attendedHours })
		};

		const existingEventIndex = member.event.findIndex(
			(historyEvent) => historyEvent.eventId === event._id.toString()
		);

		if (existingEventIndex !== -1) {
			member.events[existingEventIndex] = eventData;
		} else {
			member.event.push(eventData);
		}

		// Save both documents
		await Promise.all([event.save(), member.save()]);

		return res.status(200).json(event);
	} catch (err) {
		console.log({ err });
		return res.status(500).json({
			message: "Error updating participant attendance",
			error: err.message
		});
	}
};

const handleMarkEventAsCompleted = async (_req, res, event) => {
	try {
		event.status = false;
		const updatedEvent = await event.save();
		return res.status(200).json(updatedEvent);
	} catch (err) {
		return res.status(500).json({
			message: "Error marking event as completed",
			error: err.message
		});
	}
};

module.exports = {
	getAllEvents,
	createEvent,
	getEventById,
	updateEvent
};
