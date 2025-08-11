const mongoose = require("mongoose");

async function connectDatabase(dbUrl) {
	await mongoose.connect(dbUrl);
	return mongoose.connection;
}

module.exports = connectDatabase;
