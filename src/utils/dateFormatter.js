const formatDate = (date) => {
	if (!date) return "Not Provided";

	return new Date(date).toLocaleDateString("en-GB", {
		day: "2-digit",
		month: "long",
		year: "numeric"
	});
};

module.exports = { formatDate };
