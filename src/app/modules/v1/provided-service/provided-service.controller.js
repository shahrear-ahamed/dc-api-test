const catchAsync = require("@src/shared/catchAsync");
const { getISOWeek, getPreviousWeeks, parseWeek, getWeekLabel } = require("@src/utils/weekUtils");
const ProvidedService = require("./provided-service.model");
const ParticipantProfile = require("../participant-profile/participant-profile.model");
const CSVTrack = require("../csv-track/csv-track.model");
const Staff = require("../staff/staff.model");
const KilometerTravel = require("@src/shared/models/kilometer-travel.model");
const ProviderTravel = require("@src/shared/models/provider-travel.model");

// Upload service data with chunking support
const uploadServiceDataChunk = catchAsync(async (req, res) => {
	try {
		const { serviceDataChunk, chunkIndex, totalChunks } = req.body;
		const { groupType, data, chunkInfo, NDIS } = serviceDataChunk;

		// Get current week number (actual current week, not from data)
		const currentWeek = getISOWeek();
		const { prevWeek1, prevWeek2 } = getPreviousWeeks(currentWeek);

		console.log(
			`Current week: ${currentWeek}, Previous week 1: ${prevWeek1}, Previous week 2: ${prevWeek2}`
		);

		// Log chunk processing info
		console.log(
			`Processing chunk ${chunkIndex + 1} of ${totalChunks} - ${groupType} (${data.length} rows)`
		);

		if (groupType === "regularService") {
			// Validate and transform rows
			const validRows = [];

			for (const item of data) {
				// Validate required fields based on your model
				if (
					!item.dateOfService ||
					!item.Quantity ||
					!item.unitAmount ||
					!item.totalAmount ||
					!item.week
				) {
					console.warn(`Skipping invalid row in chunk ${chunkIndex + 1}:`, {
						rowNumber: item.rowNumber,
						NDIS: item.NDIS,
						dateOfService: item.dateOfService,
						Quantity: item.Quantity,
						unitAmount: item.unitAmount,
						totalAmount: item.totalAmount,
						week: item.week
					});
					continue;
				}

				// Transform the data to match your schema
				const transformedItem = {
					InventoryItemCode: item.InventoryItemCode || "",
					ServiceName: item.serviceName || "",
					Description: item.Description || "",
					Quantity: Number(item.Quantity),
					staffName: item.staffName || "",
					// staffId: item.staffId, // Add if you have staff ID mapping
					clientName: item.clientName || "",
					NDIS: item.NDIS || NDIS, // Using NDIS from item or chunk level
					// participantId: item.participantId, // Add if you have participant ID mapping
					dateOfService: new Date(item.dateOfService),
					timeOfService: item.timeOfService || "",
					unitAmount: Number(item.unitAmount),
					totalAmount: Number(item.totalAmount),
					week: Number(item.week) // Convert week string to number if needed
				};

				validRows.push(transformedItem);
			}

			if (validRows.length === 0) {
				return res.status(400).json({
					error: `No valid rows found in chunk ${chunkIndex + 1}`,
					chunkIndex,
					totalChunks
				});
			}

			// INCREASED BATCH SIZE - Process rows in larger batches for better performance
			const batchSize = 100; // Increased from 10 to 100
			const batches = [];
			for (let i = 0; i < validRows.length; i += batchSize) {
				batches.push(validRows.slice(i, i + batchSize));
			}

			let insertedCount = 0;
			let errorCount = 0;
			const errors = [];

			// Process batches in parallel for even better performance
			const PARALLEL_BATCH_SIZE = 3; // Process 3 batches simultaneously
			const batchGroups = [];
			for (let i = 0; i < batches.length; i += PARALLEL_BATCH_SIZE) {
				batchGroups.push(batches.slice(i, i + PARALLEL_BATCH_SIZE));
			}

			for (const batchGroup of batchGroups) {
				const batchPromises = batchGroup.map(async (batch) => {
					try {
						const result = await ProvidedService.insertMany(batch, {
							ordered: false, // Continue on individual document errors
							validateBeforeSave: true,
							// Add write concern for better performance
							writeConcern: { w: 1, j: false }
						});
						return { success: true, insertedCount: result.length, errors: [] };
					} catch (batchError) {
						console.error(`Error inserting batch in chunk ${chunkIndex + 1}:`, batchError);

						// Handle bulk write errors
						if (batchError.name === "BulkWriteError" && batchError.result) {
							const insertedInBatch = batchError.result.insertedCount || 0;
							const errorInBatch = batchError.writeErrors ? batchError.writeErrors.length : 0;

							const batchErrors = [];
							if (batchError.writeErrors) {
								batchError.writeErrors.forEach((err) => {
									batchErrors.push({
										index: err.index,
										message: err.errmsg,
										code: err.code
									});
								});
							}

							return {
								success: false,
								insertedCount: insertedInBatch,
								errorCount: errorInBatch,
								errors: batchErrors
							};
						} else {
							return {
								success: false,
								insertedCount: 0,
								errorCount: batch.length,
								errors: [{ message: batchError.message, batchSize: batch.length }]
							};
						}
					}
				});

				// Wait for all batches in this group to complete
				const results = await Promise.allSettled(batchPromises);

				// Process results
				results.forEach((result) => {
					if (result.status === "fulfilled") {
						insertedCount += result.value.insertedCount || 0;
						errorCount += result.value.errorCount || 0;
						if (result.value.errors) {
							errors.push(...result.value.errors);
						}
					} else {
						console.error("Promise rejected:", result.reason);
						errorCount += 1;
						errors.push({ message: result.reason?.message || "Unknown error" });
					}
				});
			}

			console.log(
				`Successfully inserted ${insertedCount} of ${
					validRows.length
				} valid rows from chunk ${chunkIndex + 1}`
			);

			if (errorCount > 0) {
				console.log(`${errorCount} rows failed to insert in chunk ${chunkIndex + 1}`);
			}

			// Calculate and console previous weeks' quantities
			try {
				// Use parallel aggregation for better performance
				const [prevWeek1Total, prevWeek2Total] = await Promise.all([
					ProvidedService.aggregate([
						{ $match: { week: prevWeek1 } },
						{ $group: { _id: null, totalQuantity: { $sum: "$Quantity" } } }
					]),
					ProvidedService.aggregate([
						{ $match: { week: prevWeek2 } },
						{ $group: { _id: null, totalQuantity: { $sum: "$Quantity" } } }
					])
				]);

				const prevWeek1Qty = prevWeek1Total.length > 0 ? prevWeek1Total[0].totalQuantity : 0;
				const prevWeek2Qty = prevWeek2Total.length > 0 ? prevWeek2Total[0].totalQuantity : 0;

				const participantProfile = await ParticipantProfile.findOne({
					"planDetails.NDISNumber": serviceDataChunk.NDIS
				});

				if (!participantProfile) {
					console.warn(`No ParticipantProfile found for NDIS: ${serviceDataChunk.NDIS}`);
				} else {
					if (!participantProfile.weeklyEngagement) {
						participantProfile.weeklyEngagement = {
							regular: {
								lastWeek: { week: "", amount: 0 },
								weekBeforeLast: { week: "", amount: 0 }
							},
							providerTravel: {
								lastWeek: { week: "", amount: 0 },
								weekBeforeLast: { week: "", amount: 0 }
							}
						};
					}

					// Now safe to assign
					participantProfile.weeklyEngagement.regular = {
						lastWeek: {
							week: prevWeek1.toString(),
							amount: prevWeek1Qty
						},
						weekBeforeLast: {
							week: prevWeek2.toString(),
							amount: prevWeek2Qty
						}
					};

					await participantProfile.save();
					console.log(`✅ weeklyEngagement.regular updated for NDIS ${serviceDataChunk.NDIS}`);
				}
			} catch (weekCalculationError) {
				console.error("Error calculating previous weeks quantities:", weekCalculationError);
			}

			res.status(200).json({
				message: `${groupType} chunk ${chunkIndex + 1} of ${totalChunks} processed successfully`,
				chunkIndex,
				totalChunks,
				processedRows: validRows.length,
				insertedRows: insertedCount,
				errorRows: errorCount,
				errors: errors.length > 0 ? errors : undefined,
				chunkInfo: chunkInfo || {}
			});
		} else if (groupType === "providerTravel") {
			// Apply same optimizations to providerTravel processing
			const validRows = [];

			for (const item of data) {
				if (
					!item.dateOfService ||
					!item.Quantity ||
					!item.unitAmount ||
					!item.totalAmount ||
					!item.week
				) {
					console.warn(`Skipping invalid row in chunk ${chunkIndex + 1}:`, {
						rowNumber: item.rowNumber,
						NDIS: item.NDIS,
						dateOfService: item.dateOfService,
						Quantity: item.Quantity,
						unitAmount: item.unitAmount,
						totalAmount: item.totalAmount,
						week: item.week
					});
					continue;
				}

				const transformedItem = {
					InventoryItemCode: item.InventoryItemCode || "",
					ServiceName: item.serviceName || "",
					Description: item.Description || "",
					Quantity: Number(item.Quantity),
					staffName: item.staffName || "",
					clientName: item.clientName || "",
					NDIS: item.NDIS || NDIS,
					dateOfService: new Date(item.dateOfService),
					timeOfService: item.timeOfService || "",
					unitAmount: Number(item.unitAmount),
					totalAmount: Number(item.totalAmount),
					week: Number(item.week)
				};

				validRows.push(transformedItem);
			}

			if (validRows.length === 0) {
				return res.status(400).json({
					error: `No valid rows found in chunk ${chunkIndex + 1}`,
					chunkIndex,
					totalChunks
				});
			}

			// INCREASED BATCH SIZE for providerTravel too
			const batchSize = 100; // Increased from 10 to 100
			const batches = [];
			for (let i = 0; i < validRows.length; i += batchSize) {
				batches.push(validRows.slice(i, i + batchSize));
			}

			let insertedCount = 0;
			let errorCount = 0;
			const errors = [];

			// Process batches in parallel
			const PARALLEL_BATCH_SIZE = 3;
			const batchGroups = [];
			for (let i = 0; i < batches.length; i += PARALLEL_BATCH_SIZE) {
				batchGroups.push(batches.slice(i, i + PARALLEL_BATCH_SIZE));
			}

			for (const batchGroup of batchGroups) {
				const batchPromises = batchGroup.map(async (batch) => {
					try {
						const result = await ProviderTravel.insertMany(batch, {
							ordered: false,
							validateBeforeSave: true,
							writeConcern: { w: 1, j: false }
						});
						return { success: true, insertedCount: result.length, errors: [] };
					} catch (batchError) {
						console.error(`Error inserting batch in chunk ${chunkIndex + 1}:`, batchError);

						if (batchError.name === "BulkWriteError" && batchError.result) {
							const insertedInBatch = batchError.result.insertedCount || 0;
							const errorInBatch = batchError.writeErrors ? batchError.writeErrors.length : 0;

							const batchErrors = [];
							if (batchError.writeErrors) {
								batchError.writeErrors.forEach((err) => {
									batchErrors.push({
										index: err.index,
										message: err.errmsg,
										code: err.code
									});
								});
							}

							return {
								success: false,
								insertedCount: insertedInBatch,
								errorCount: errorInBatch,
								errors: batchErrors
							};
						} else {
							return {
								success: false,
								insertedCount: 0,
								errorCount: batch.length,
								errors: [{ message: batchError.message, batchSize: batch.length }]
							};
						}
					}
				});

				const results = await Promise.allSettled(batchPromises);

				results.forEach((result) => {
					if (result.status === "fulfilled") {
						insertedCount += result.value.insertedCount || 0;
						errorCount += result.value.errorCount || 0;
						if (result.value.errors) {
							errors.push(...result.value.errors);
						}
					} else {
						console.error("Promise rejected:", result.reason);
						errorCount += 1;
						errors.push({ message: result.reason?.message || "Unknown error" });
					}
				});
			}

			console.log(
				`Successfully inserted ${insertedCount} of ${
					validRows.length
				} valid rows from chunk ${chunkIndex + 1}`
			);

			if (errorCount > 0) {
				console.log(`${errorCount} rows failed to insert in chunk ${chunkIndex + 1}`);
			}

			// Calculate previous weeks' quantities with parallel aggregation
			try {
				const [prevWeek1Total, prevWeek2Total] = await Promise.all([
					ProviderTravel.aggregate([
						{ $match: { week: prevWeek1 } },
						{ $group: { _id: null, totalQuantity: { $sum: "$Quantity" } } }
					]),
					ProviderTravel.aggregate([
						{ $match: { week: prevWeek2 } },
						{ $group: { _id: null, totalQuantity: { $sum: "$Quantity" } } }
					])
				]);

				const prevWeek1Qty = prevWeek1Total.length > 0 ? prevWeek1Total[0].totalQuantity : 0;
				const prevWeek2Qty = prevWeek2Total.length > 0 ? prevWeek2Total[0].totalQuantity : 0;

				const participantProfile = await ParticipantProfile.findOne({
					"planDetails.NDISNumber": serviceDataChunk.NDIS
				});

				if (!participantProfile) {
					console.warn(`No ParticipantProfile found for NDIS: ${serviceDataChunk.NDIS}`);
				} else {
					if (!participantProfile.weeklyEngagement) {
						participantProfile.weeklyEngagement = {
							regular: {
								lastWeek: { week: "", amount: 0 },
								weekBeforeLast: { week: "", amount: 0 }
							},
							providerTravel: {
								lastWeek: { week: "", amount: 0 },
								weekBeforeLast: { week: "", amount: 0 }
							}
						};
					}

					participantProfile.weeklyEngagement.providerTravel = {
						lastWeek: {
							week: prevWeek1.toString(),
							amount: prevWeek1Qty
						},
						weekBeforeLast: {
							week: prevWeek2.toString(),
							amount: prevWeek2Qty
						}
					};

					await participantProfile.save();
					console.log(
						`✅ weeklyEngagement.providerTravel updated for NDIS ${serviceDataChunk.NDIS}`
					);
				}
			} catch (weekCalculationError) {
				console.error("Error calculating previous weeks quantities:", weekCalculationError);
			}

			res.status(200).json({
				message: `${groupType} chunk ${chunkIndex + 1} of ${totalChunks} processed successfully`,
				chunkIndex,
				totalChunks,
				processedRows: validRows.length,
				insertedRows: insertedCount,
				errorRows: errorCount,
				errors: errors.length > 0 ? errors : undefined,
				chunkInfo: chunkInfo || {}
			});
		} else {
			// Process KilometerTravel data (or any other group types)
			const validRows = [];

			for (const item of data) {
				if (
					!item.dateOfService ||
					!item.Quantity ||
					!item.unitAmount ||
					!item.totalAmount ||
					!item.week
				) {
					console.warn(`Skipping invalid row in chunk ${chunkIndex + 1}:`, {
						rowNumber: item.rowNumber,
						NDIS: item.NDIS,
						dateOfService: item.dateOfService,
						Quantity: item.Quantity,
						unitAmount: item.unitAmount,
						totalAmount: item.totalAmount,
						week: item.week
					});
					continue;
				}

				const transformedItem = {
					InventoryItemCode: item.InventoryItemCode || "",
					ServiceName: item.serviceName || "",
					Description: item.Description || "",
					Quantity: Number(item.Quantity),
					staffName: item.staffName || "",
					clientName: item.clientName || "",
					NDIS: item.NDIS || NDIS,
					dateOfService: new Date(item.dateOfService),
					timeOfService: item.timeOfService || "",
					unitAmount: Number(item.unitAmount),
					totalAmount: Number(item.totalAmount),
					week: Number(item.week)
				};

				validRows.push(transformedItem);
			}

			if (validRows.length === 0) {
				return res.status(400).json({
					error: `No valid rows found in chunk ${chunkIndex + 1}`,
					chunkIndex,
					totalChunks
				});
			}

			// INCREASED BATCH SIZE for KilometerTravel
			const batchSize = 100;
			const batches = [];
			for (let i = 0; i < validRows.length; i += batchSize) {
				batches.push(validRows.slice(i, i + batchSize));
			}

			let insertedCount = 0;
			let errorCount = 0;
			const errors = [];

			// Process batches in parallel
			const PARALLEL_BATCH_SIZE = 3;
			const batchGroups = [];
			for (let i = 0; i < batches.length; i += PARALLEL_BATCH_SIZE) {
				batchGroups.push(batches.slice(i, i + PARALLEL_BATCH_SIZE));
			}

			for (const batchGroup of batchGroups) {
				const batchPromises = batchGroup.map(async (batch) => {
					try {
						const result = await KilometerTravel.insertMany(batch, {
							ordered: false,
							validateBeforeSave: true,
							writeConcern: { w: 1, j: false }
						});
						return { success: true, insertedCount: result.length, errors: [] };
					} catch (batchError) {
						console.error(`Error inserting batch in chunk ${chunkIndex + 1}:`, batchError);

						if (batchError.name === "BulkWriteError" && batchError.result) {
							const insertedInBatch = batchError.result.insertedCount || 0;
							const errorInBatch = batchError.writeErrors ? batchError.writeErrors.length : 0;

							const batchErrors = [];
							if (batchError.writeErrors) {
								batchError.writeErrors.forEach((err) => {
									batchErrors.push({
										index: err.index,
										message: err.errmsg,
										code: err.code
									});
								});
							}

							return {
								success: false,
								insertedCount: insertedInBatch,
								errorCount: errorInBatch,
								errors: batchErrors
							};
						} else {
							return {
								success: false,
								insertedCount: 0,
								errorCount: batch.length,
								errors: [{ message: batchError.message, batchSize: batch.length }]
							};
						}
					}
				});

				const results = await Promise.allSettled(batchPromises);

				results.forEach((result) => {
					if (result.status === "fulfilled") {
						insertedCount += result.value.insertedCount || 0;
						errorCount += result.value.errorCount || 0;
						if (result.value.errors) {
							errors.push(...result.value.errors);
						}
					} else {
						console.error("Promise rejected:", result.reason);
						errorCount += 1;
						errors.push({ message: result.reason?.message || "Unknown error" });
					}
				});
			}

			console.log(
				`Successfully inserted ${insertedCount} of ${
					validRows.length
				} valid rows from chunk ${chunkIndex + 1}`
			);

			if (errorCount > 0) {
				console.log(`${errorCount} rows failed to insert in chunk ${chunkIndex + 1}`);
			}

			// Calculate previous weeks' quantities with parallel aggregation for KilometerTravel
			try {
				const [prevWeek1Total, prevWeek2Total] = await Promise.all([
					KilometerTravel.aggregate([
						{ $match: { week: prevWeek1 } },
						{ $group: { _id: null, totalQuantity: { $sum: "$Quantity" } } }
					]),
					KilometerTravel.aggregate([
						{ $match: { week: prevWeek2 } },
						{ $group: { _id: null, totalQuantity: { $sum: "$Quantity" } } }
					])
				]);

				const prevWeek1Qty = prevWeek1Total.length > 0 ? prevWeek1Total[0].totalQuantity : 0;
				const prevWeek2Qty = prevWeek2Total.length > 0 ? prevWeek2Total[0].totalQuantity : 0;

				console.log(
					`KilometerTravel - Previous week ${prevWeek1}: ${prevWeek1Qty}, Week ${prevWeek2}: ${prevWeek2Qty}`
				);

				// Note: KilometerTravel data might not need to update participant profiles
				// If it does, you can follow the same pattern as providerTravel above
			} catch (weekCalculationError) {
				console.error(
					"Error calculating previous weeks quantities for KilometerTravel:",
					weekCalculationError
				);
			}

			res.status(200).json({
				message: `${groupType} chunk ${chunkIndex + 1} of ${totalChunks} processed successfully`,
				chunkIndex,
				totalChunks,
				processedRows: validRows.length,
				insertedRows: insertedCount,
				errorRows: errorCount,
				errors: errors.length > 0 ? errors : undefined,
				chunkInfo: chunkInfo || {}
			});
		}
	} catch (error) {
		console.error("Error uploading service data chunk:", error);

		res.status(500).json({
			error: "Internal server error",
			message: error.message,
			chunkIndex: req.body.chunkIndex,
			totalChunks: req.body.totalChunks,
			details: process.env.NODE_ENV === "development" ? error.stack : undefined
		});
	}
});

// Generic function to group by week
const groupByWeek = catchAsync((items, typeKey) => {
	const grouped = items.reduce((acc, item) => {
		const weekKey = item.week.toString();
		const { weekPart, year } = parseWeek(item.week);

		if (!acc[weekKey]) {
			acc[weekKey] = {
				week: item.week,
				weekLabel: getWeekLabel(item.week),
				weekNumber: weekPart,
				year,
				totalAmount: 0,
				totalQuantity: 0,
				serviceCount: 0,
				[typeKey]: []
			};
		}

		acc[weekKey].totalAmount += item.totalAmount || 0;
		acc[weekKey].totalQuantity += item.Quantity || 0;
		acc[weekKey].serviceCount += 1;
		acc[weekKey][typeKey].push(item);

		return acc;
	}, {});

	return Object.values(grouped).sort((a, b) =>
		a.year !== b.year ? a.year - b.year : a.weekNumber - b.weekNumber
	);
});

// GET /services/:NDIS
const getServicesByClientNDIS = catchAsync(async (req, res) => {
	try {
		const { NDIS } = req.params;
		const services = await ProvidedService.find({ NDIS });

		// Get unique staff names from services
		const staffNames = [
			...new Set(services.map((service) => service.staffName).filter((name) => name))
		];

		// Fetch staff data from Staff model
		const staffData = await Staff.find({ staffName: { $in: staffNames } }, "staffName avatar");

		// Create a staff lookup map
		const staffMap = staffData.reduce((map, staff) => {
			map[staff.staffName] = {
				staffName: staff.staffName,
				avatar: staff.avatar
			};
			return map;
		}, {});

		// Transform services to include staff information
		const servicesWithStaffInfo = services.map((service) => ({
			...service.toObject(),
			staffName: service.staffName || "",
			staffAvatar: staffMap[service.staffName]?.avatar || ""
		}));

		const grouped = groupByWeek(servicesWithStaffInfo, "services")?.reverse();

		const totalAmount = grouped.reduce((sum, group) => sum + group.totalAmount, 0);

		// Calculate staff summary
		const staffSummary = services.reduce((acc, service) => {
			const staffName = service.staffName;
			if (!staffName) return acc;

			if (!acc[staffName]) {
				acc[staffName] = {
					staffName,
					staffAvatar: staffMap[staffName]?.avatar || "",
					totalHours: 0,
					serviceCount: 0
				};
			}

			acc[staffName].totalHours += service.Quantity || 0;
			acc[staffName].serviceCount += 1;

			return acc;
		}, {});

		// Calculate total hours for percentage calculation
		const totalHours = Object.values(staffSummary).reduce(
			(sum, staff) => sum + staff.totalHours,
			0
		);

		// Convert to array and add percentage
		const staffArray = Object.values(staffSummary).map((staff) => ({
			staffName: staff.staffName,
			staffAvatar: staff.staffAvatar,
			totalHours: staff.totalHours,
			percentage: totalHours > 0 ? Math.round((staff.totalHours / totalHours) * 100) : 0
		}));

		// Sort by total hours (descending)
		staffArray.sort((a, b) => b.totalHours - a.totalHours);

		res.status(200).json({
			totalAmount,
			totalHours,
			staff: staffArray || [],
			grouped
		});
	} catch (error) {
		console.error("Error fetching services by NDIS:", error);
		res.status(500).json({ error: "Internal server error" });
	}
});

// GET /provider-travel/:NDIS
const getProviderTravelByClientNDIS = catchAsync(async (req, res) => {
	try {
		const { NDIS } = req.params;
		const travels = await ProviderTravel.find({ NDIS });

		// Get unique staff names from travels
		const staffNames = [
			...new Set(travels.map((travel) => travel.staffName).filter((name) => name))
		];

		// Fetch staff data from Staff model
		const staffData = await Staff.find({ staffName: { $in: staffNames } }, "staffName avatar");

		// Create a staff lookup map
		const staffMap = staffData.reduce((map, staff) => {
			map[staff.staffName] = {
				staffName: staff.staffName,
				avatar: staff.avatar
			};
			return map;
		}, {});

		// Transform travels to include staff information
		const providerTravelWithStaffInfo = travels.map((travel) => ({
			...travel.toObject(),
			staffName: travel.staffName || "",
			staffAvatar: staffMap[travel.staffName]?.avatar || ""
		}));

		const grouped = groupByWeek(providerTravelWithStaffInfo, "providerTravel")?.reverse();

		const totalAmount = grouped.reduce((sum, group) => sum + group.totalAmount, 0);

		// Calculate staff summary
		const staffSummary = travels.reduce((acc, travel) => {
			const staffName = travel.staffName;
			if (!staffName) return acc;

			if (!acc[staffName]) {
				acc[staffName] = {
					staffName,
					staffAvatar: staffMap[staffName]?.avatar || "",
					totalHours: 0,
					totalDistance: 0,
					travelCount: 0
				};
			}

			acc[staffName].totalHours += travel.Quantity || 0;
			acc[staffName].totalDistance += travel.distance || 0;
			acc[staffName].travelCount += 1;

			return acc;
		}, {});

		// Calculate total hours for percentage calculation
		const totalHours = Object.values(staffSummary).reduce(
			(sum, staff) => sum + staff.totalHours,
			0
		);
		const totalDistance = Object.values(staffSummary).reduce(
			(sum, staff) => sum + staff.totalDistance,
			0
		);

		// Convert to array and add percentage
		const staffArray = Object.values(staffSummary).map((staff) => ({
			staffName: staff.staffName,
			staffAvatar: staff.staffAvatar,
			totalHours: staff.totalHours,
			totalDistance: staff.totalDistance,
			travelCount: staff.travelCount,
			percentage: totalHours > 0 ? Math.round((staff.totalHours / totalHours) * 100) : 0
		}));

		// Sort by total hours (descending)
		staffArray.sort((a, b) => b.totalHours - a.totalHours);

		res.status(200).json({
			totalAmount,
			totalHours,
			totalDistance,
			staff: staffArray,
			grouped
		});
	} catch (error) {
		console.error("Error fetching providerTravel by NDIS:", error);
		res.status(500).json({ error: "Internal server error" });
	}
});

// Get all providerTravel by staff name
const getServicesByStaffName = catchAsync(async (req, res) => {
	try {
		const { staffName } = req.params;

		const services = await ProvidedService.find({ staffName });

		res.status(200).json(services);
	} catch (error) {
		console.error("Error fetching services by staffName:", error);
		res.status(500).json({ error: "Internal server error" });
	}
});

const uploadTrackData = catchAsync(async (req, res) => {
	try {
		const { trackData } = req.body;

		// Save trackData in CSVTrack
		if (trackData) {
			await CSVTrack.create(trackData);
		}

		res.status(200).json({ message: "Track data uploaded successfully" });
	} catch (error) {
		console.error("Error uploading track data:", error);
		res.status(500).json({ error: "Internal server error" });
	}
});

module.exports = {
	uploadServiceDataChunk,
	getServicesByClientNDIS,
	getServicesByStaffName,
	uploadTrackData,
	getProviderTravelByClientNDIS
};
