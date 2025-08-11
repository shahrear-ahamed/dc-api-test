// Parse WWYY to week & year
const parseWeek = (weekNum) => {
	const weekStr = weekNum.toString();
	const weekPart = weekStr.length === 4 ? parseInt(weekStr.slice(0, 2)) : Math.floor(weekNum / 100);
	const yearPart = weekStr.length === 4 ? parseInt(weekStr.slice(2, 4)) : weekNum % 100;
	return { weekPart, year: 2000 + yearPart };
};

// Format label like: Week 24 (10/6 - 16/6)
const getWeekLabel = (weekNum) => {
	const { weekPart, year } = parseWeek(weekNum);

	const firstDayOfYear = new Date(year, 0, 1);
	const dayOffset = (weekPart - 1) * 7;
	const weekStart = new Date(firstDayOfYear);
	weekStart.setDate(firstDayOfYear.getDate() + dayOffset - firstDayOfYear.getDay() + 1);

	const weekEnd = new Date(weekStart.getTime() + 6 * 86400000); // 6 days later

	return `Week ${weekPart} (${weekStart.getDate()}/${weekStart.getMonth() + 1} - ${weekEnd.getDate()}/${weekEnd.getMonth() + 1})`;
};

const getISOWeek = (date = new Date()) => {
	const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
	const dayNum = d.getUTCDay() || 7;
	d.setUTCDate(d.getUTCDate() + 4 - dayNum);
	const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
	const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
	const yearShort = d.getUTCFullYear().toString().slice(-2);
	const weekFormatted = weekNo.toString().padStart(2, "0");
	return parseInt(`${weekFormatted}${yearShort}`);
};

const getPreviousWeeks = (currentWeek) => {
	const week = parseInt(currentWeek.toString().slice(0, 2));
	const year = parseInt(currentWeek.toString().slice(2));

	const getWeekYearString = (w, y) =>
		`${w.toString().padStart(2, "0")}${y.toString().padStart(2, "0")}`;

	let prevWeek1, prevWeek2;

	if (week > 2) {
		prevWeek1 = parseInt(getWeekYearString(week - 1, year));
		prevWeek2 = parseInt(getWeekYearString(week - 2, year));
	} else if (week === 2) {
		prevWeek1 = parseInt(getWeekYearString(1, year));
		prevWeek2 = parseInt(getWeekYearString(52, year - 1));
	} else if (week === 1) {
		prevWeek1 = parseInt(getWeekYearString(52, year - 1));
		prevWeek2 = parseInt(getWeekYearString(51, year - 1));
	}

	return { prevWeek1, prevWeek2 };
};

module.exports = { parseWeek, getWeekLabel, getISOWeek, getPreviousWeeks };
