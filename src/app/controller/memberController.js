const careViewBudget = require("@src/utils/careViewBudget");
const Member = require("../model/Member");

const getAllMembers = async (_req, res) => {
	const members = await Member.find();
	if (!members) return res.status(204).json({ message: "No Members found" });

	res.json(members);
};

const createNewMember = async (req, res) => {
	if (!req?.body?.name || !req?.body?.ndis || !req?.body?.community)
		return res.status(400).json({ message: "name and ndis names are required" });

	const isMember = await careViewBudget(req.body.ndis);
	if (isMember === false)
		return res.status(404).json({
			message: `No member with ${req.body.ndis} exists in DC plan management`
		});

	const existingMember = await Member.findOne({ ndis: req.body.ndis });
	if (existingMember) {
		return res.status(404).json({ message: "Member already exists" });
	}

	try {
		const result = await Member.create({
			name: req.body.name,
			ndis: req.body.ndis,
			community: req.body.community
		});

		res.status(201).json(result);
	} catch (error) {
		console.log(error);
	}
};

const updateMember = async (req, res) => {
	// Check if ID is provided
	if (!req?.body?.id) return res.status(400).json({ message: "ID parameter required" });

	try {
		// Find member by ID
		const member = await Member.findOne({ _id: req.body.id }).exec();

		// Handle if member not found
		if (!member) {
			return res.status(204).json({ message: `No member matches ID ${req.body.id}` });
		}

		// Update member fields based on request body
		if (req.body?.name) {
			member.name = req.body.name;
		}

		if (req.body?.ndis) {
			member.ndis = req.body.ndis;
		}

		if (req.body?.community) {
			member.community = req.body.community; // Fix assignment to correct field
		}

		// Update isOver and isUnder based on mutually exclusive logic
		if (req.body?.isOver !== undefined) {
			member.isOver = Boolean(req.body.isOver);
			if (member.isOver) {
				member.isUnder = false; // Ensure mutual exclusivity
			}
		}

		if (req.body?.isUnder !== undefined) {
			member.isUnder = Boolean(req.body.isUnder);
			if (member.isUnder) {
				member.isOver = false; // Ensure mutual exclusivity
			}
		}

		// Save the updated member
		const result = await member.save();
		res.json(result);
	} catch (error) {
		// Error handling for any issues during the database operation
		console.error(error);
		res.status(500).json({ message: "An error occurred while updating the member." });
	}
};

const deleteMember = async (req, res) => {
	if (!req?.body?.id) return res.status(400).json({ message: "ID parameter required" });

	const member = await Member.findOne({ _id: req.body.id }).exec();
	if (!member) {
		return res.status(204).json({ message: `${req.body.id} not found` });
	}

	const result = await member.deleteOne({ _id: req.body.id });
	res.json(result);
};

const getMember = async (req, res) => {
	if (!req?.params?.id) return res.status(400).json({ message: "ID parameter required" });

	const member = await Member.findOne({ _id: req.params.id }).exec();

	if (!member) {
		return res.status(204).json({ message: `${req.params.id} not found` });
	}

	const memberInfo = await careViewBudget(member.ndis);

	res.json(memberInfo);
};

module.exports = {
	getAllMembers,
	createNewMember,
	updateMember,
	deleteMember,
	getMember
};
