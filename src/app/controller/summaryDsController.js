const DsSale = require("../model/accounts/DsWeeklySummary");

const getAllSummary = async (_req, res) => {
	const sales = await DsSale.find();
	if (!sales) return res.status(204).json({ message: "No Sales Found" });

	res.json(sales);
};

const createSummary = async (req, res) => {
	console.log("request", req.body);
	if (!req.body.weekEnding)
		return res.status(400).json({ message: "week start and week end date is required" });

	const weekEndingDate = new Date(req.body.weekEnding);

	const isWeekEnd = await DsSale.findOne({ weekEnding: req.body.weekEnding });
	if (isWeekEnd) return res.status(404).json({ message: "sales exists with this weekend" });

	const a = Number(req.body.communityA);
	const b = Number(req.body.communityB);
	const c = Number(req.body.communityC);
	const d = Number(req.body.communityD);
	const totalHours = a + b + c + d;

	const weeklySummary = {
		weekEnding: weekEndingDate,
		communityA: a,
		communityB: b,
		communityC: c,
		communityD: d,
		totalHours: totalHours
	};

	try {
		const result = await DsSale.create(weeklySummary);
		console.log(result);

		res.status(201).json(result);
	} catch (_error) {
		res.status(400).json({ message: "error creating sales" });
	}
};

const deleteOne = async (req, res) => {
	if (!req?.body?.id) return res.status(400).json({ message: "ID parameter required" });

	const sales = await DsSale.findById(req.body.id).exec();

	if (!sales) return res.status(204).json({ message: `${req.body.id} not found` });

	const result = await DsSale.deleteOne({ _id: req.body.id });

	res.json(result);
};

module.exports = {
	getAllSummary,
	createSummary,
	deleteOne
};
