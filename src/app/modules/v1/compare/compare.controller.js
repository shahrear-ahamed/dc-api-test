const { StatusCodes } = require("http-status-codes");
const StaffTravel = require("../staff-travel/staff-travel.model");
const KilometerTravel = require("@src/shared/models/kilometer-travel.model");
const catchAsync = require("@src/shared/catchAsync");
const sendResponse = require("@src/shared/sendResponse");
const {
	isRecordMatch,
	createMismatchRecord,
	createMissingRecord
} = require("@src/utils/compareTravels");

// Helper function to validate date range
const validateDateRange = (dateFrom, dateTo) => {
	const start = new Date(dateFrom);
	const end = new Date(dateTo);

	// Check if dates are valid
	if (Number.isNaN(start.getTime() || end.getTime())) {
		return {
			isValid: false,
			error: "Invalid date format. Please provide valid dates in YYYY-MM-DD format."
		};
	}

	// Check if start date is not in the future
	const today = new Date();
	today.setHours(23, 59, 59, 999); // Set to end of today
	if (start > today) {
		return {
			isValid: false,
			error: "Start date cannot be in the future."
		};
	}

	// Check if end date is after start date
	if (end <= start) {
		return {
			isValid: false,
			error: "End date must be after start date."
		};
	}

	// Check if date range exceeds 2 months
	const twoMonthsLater = new Date(start);
	twoMonthsLater.setMonth(twoMonthsLater.getMonth() + 2);

	if (end > twoMonthsLater) {
		return {
			isValid: false,
			error: "Date range cannot exceed 2 months. Please select a shorter date range."
		};
	}

	// Check if end date is not in the future
	if (end > today) {
		return {
			isValid: false,
			error: "End date cannot be in the future."
		};
	}

	return {
		isValid: true,
		start,
		end
	};
};

const compareProvidedTravel = catchAsync(async (req, res) => {
	try {
		const { dateFrom, dateTo, type } = req.query;

		// Basic validation for required parameters
		if (!dateFrom || !dateTo || !type) {
			return sendResponse(res, {
				statusCode: StatusCodes.BAD_REQUEST,
				success: false,
				message: "Missing required query parameters: dateFrom, dateTo, and type are required."
			});
		}

		// Validate type parameter
		if (!["mismatch", "missing"].includes(type)) {
			return sendResponse(res, {
				statusCode: StatusCodes.BAD_REQUEST,
				success: false,
				message: 'Invalid type. Supported values are "mismatch" and "missing".'
			});
		}

		// Validate date range
		const dateValidation = validateDateRange(dateFrom, dateTo);
		if (!dateValidation.isValid) {
			return sendResponse(res, {
				statusCode: StatusCodes.BAD_REQUEST,
				success: false,
				message: dateValidation.error
			});
		}

		const { start, end } = dateValidation;

		// Fetch data with validated date range
		const [staffTravels, kilometerTravels] = await Promise.all([
			StaffTravel.find({
				dateOfService: { $gte: start, $lte: end }
			}),

			KilometerTravel.find({
				dateOfService: { $gte: start, $lte: end }
			})
		]);

		const results = [];

		if (type === "mismatch") {
			// Find quantity mismatches in perfectly matched records
			for (const staffRecord of staffTravels) {
				const matchedProviders = kilometerTravels.filter((providerRecord) =>
					isRecordMatch(staffRecord, providerRecord)
				);

				for (const providerRecord of matchedProviders) {
					if (providerRecord.Quantity !== staffRecord.Quantity) {
						results.push(createMismatchRecord(staffRecord, providerRecord));
					}
				}
			}
		}

		if (type === "missing") {
			// Find staff travels missing from provider travels
			for (const staffRecord of staffTravels) {
				const hasMatch = kilometerTravels.some((providerRecord) =>
					isRecordMatch(staffRecord, providerRecord)
				);

				if (!hasMatch) {
					results.push(createMissingRecord(staffRecord, "staffTravel"));
				}
			}

			// Find provider travels missing from staff travels
			for (const providerRecord of kilometerTravels) {
				const hasMatch = staffTravels.some((staffRecord) =>
					isRecordMatch(staffRecord, providerRecord)
				);

				if (!hasMatch) {
					results.push(createMissingRecord(providerRecord, "providerTravel"));
				}
			}
		}

		return sendResponse(res, {
			statusCode: StatusCodes.OK,
			success: true,
			message: `${type === "mismatch" ? "Mismatch" : "Missing"} comparison successful`,
			data: {
				results: results,
				totalRecords: results.length,
				dateRange: {
					from: start.toISOString().split("T")[0],
					to: end.toISOString().split("T")[0]
				}
			}
		});
	} catch (error) {
		return sendResponse(res, {
			statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
			success: false,
			message: "An error occurred while comparing travel data",
			data: {
				error: error.message,
				stack: process.env.NODE_ENV === "development" ? error.stack : undefined
			}
		});
	}
});

module.exports = { compareProvidedTravel };
