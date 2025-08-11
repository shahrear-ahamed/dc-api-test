const DsSale = require("../model/accounts/SalesDS");

const getAllSales = async (_req, res) => {
	const sales = await DsSale.find();
	if (!sales) return res.status(204).json({ message: "No Sales Found" });

	res.json(sales);
};

const createSales = async (req, res) => {
	if (!req.body.weekStart || !req.body.weekEnd)
		return res.status(400).json({ message: "week start and week end date is required" });

	const isWeekEnd = await DsSale.findOne({ weekEnd: req.body.weekEnd });
	if (isWeekEnd)
		return res.status(404).json({ message: "sales does not exists with this weekend" });

	try {
		const result = await DsSale.create(req.body);
		res.status(201).json(result);
	} catch (_error) {
		res.status(400).json({ message: "error creating sales" });
	}
};

const updateExpense = async (req, res) => {
	if (!req?.body?.weekEnd) return res.status(400).json({ message: "ID parameter required" });

	const sales = await DsSale.findOne({ weekEnd: req.body.weekEnd }).exec();

	if (!sales) return res.status(204).json({ message: `${req.body.weekEnd} not found` });

	const updatedSales = await DsSale.updateOne(
		{ weekEnd: req.body.weekEnd },
		{ $set: { expenses: req.body.expenses } }
	);

	// biome-ignore lint/suspicious/noDoubleEquals: <>
	if (updatedSales.nModified == 0) return res.status(400).json({ message: "No sales updated" });

	res.json(updatedSales);
};

const deleteOne = async (req, res) => {
	if (!req?.body?.id) return res.status(400).json({ message: "ID parameter required" });

	const sales = await DsSale.findById(req.body.id).exec();

	if (!sales) return res.status(204).json({ message: `${req.body.id} not found` });

	const result = await DsSale.deleteOne({ _id: req.body.id });

	res.json(result);
};

const deleteAllSales = async (_req, res) => {
	try {
		const result = await DsSale.deleteMany({});
		res.json({
			message: `${result.deletedCount} sales were deleted successfully`
		});
	} catch (err) {
		res.status(500).json({ message: err.message });
	}
};

module.exports = {
	getAllSales,
	createSales,
	updateExpense,
	deleteOne,
	deleteAllSales
};
