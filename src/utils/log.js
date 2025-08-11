const util = require("util");

const colors = {
	reset: "\x1b[0m",
	fg: {
		red: "\x1b[31m",
		green: "\x1b[32m",
		yellow: "\x1b[33m",
		cyan: "\x1b[36m",
		white: "\x1b[37m"
	}
};

function colorize(colorCode, message) {
	return `${colorCode}${message}${colors.reset}`;
}

module.exports = {
	log: (...args) => console.log(...args),

	info: (...args) => {
		const msg = util.format(...args);
		console.info(colorize(colors.fg.cyan, `ℹ️ INFO: ${msg}`));
	},

	success: (...args) => {
		const msg = util.format(...args);
		console.log(colorize(colors.fg.green, `✅ SUCCESS: ${msg}`));
	},

	warn: (...args) => {
		const msg = util.format(...args);
		console.warn(colorize(colors.fg.yellow, `⚠️ WARN: ${msg}`));
	},

	error: (...args) => {
		const msg = util.format(...args);
		console.error(colorize(colors.fg.red, `❌ ERROR: ${msg}`));
	},

	table: (data) => {
		console.table(data);
	},

	time: (label = "default") => {
		console.time(label);
	},

	timeEnd: (label = "default") => {
		console.timeEnd(label);
	}
};
