const catchAsync = require("@src/shared/catchAsync");
const { StatusCodes } = require("http-status-codes");
const DsSale = require("./sale.model");

const getAllSales = catchAsync(async (_req, res) => {
	const sales = await DsSale.find();
	if (!sales) return res.status(StatusCodes.NO_CONTENT).json({ message: "No Sales Found" });

	res.json(sales);
});

const createSales = catchAsync(async (req, res) => {
	if (!req.body.weekStart || !req.body.weekEnd)
		return res
			.status(StatusCodes.BAD_REQUEST)
			.json({ message: "week start and week end date is required" });

	const isWeekEnd = await DsSale.findOne({ weekEnd: req.body.weekEnd });
	if (isWeekEnd)
		return res
			.status(StatusCodes.NOT_FOUND)
			.json({ message: "sales does not exists with this weekend" });

	try {
		const result = await DsSale.create(req.body);
		res.status(StatusCodes.CREATED).json(result);
	} catch (_error) {
		res.status(StatusCodes.BAD_REQUEST).json({ message: "error creating sales" });
	}
});

const updateExpense = catchAsync(async (req, res) => {
	if (!req?.body?.weekEnd)
		return res.status(StatusCodes.BAD_REQUEST).json({ message: "ID parameter required" });

	const sales = await DsSale.findOne({ weekEnd: req.body.weekEnd }).exec();

	if (!sales)
		return res.status(StatusCodes.NO_CONTENT).json({ message: `${req.body.weekEnd} not found` });

	const updatedSales = await DsSale.updateOne(
		{ weekEnd: req.body.weekEnd },
		{ $set: { expenses: req.body.expenses } }
	);

	// biome-ignore lint/suspicious/noDoubleEquals: <>
	if (updatedSales.nModified == 0)
		return res.status(StatusCodes.BAD_REQUEST).json({ message: "No sales updated" });

	res.json(updatedSales);
});

const deleteOne = catchAsync(async (req, res) => {
	if (!req?.body?.id)
		return res.status(StatusCodes.BAD_REQUEST).json({ message: "ID parameter required" });

	const sales = await DsSale.findById(req.body.id).exec();

	if (!sales)
		return res.status(StatusCodes.NO_CONTENT).json({ message: `${req.body.id} not found` });

	const result = await DsSale.deleteOne({ _id: req.body.id });

	res.json(result);
});

const deleteAllSales = catchAsync(async (_req, res) => {
	try {
		const result = await DsSale.deleteMany({});
		res.json({
			message: `${result.deletedCount} sales were deleted successfully`
		});
	} catch (err) {
		res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ message: err.message });
	}
});

module.exports = {
	getAllSales,
	createSales,
	updateExpense,
	deleteOne,
	deleteAllSales
};
