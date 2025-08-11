const { ChatOpenAI } = require("@langchain/openai");
const config = require("@src/config");
const catchAsync = require("@src/shared/catchAsync");
const sendResponse = require("@src/shared/sendResponse");
const buildPrompt = require("@src/utils/promptBuilder");

const ChatGPT = new ChatOpenAI({
	openAIApiKey: config.openAiApi,
	modelName: "gpt-3.5-turbo",
	temperature: 0.7
});

const generateActionSteps = catchAsync(async (req, res) => {
	const { title, risks = [], disability = "", preferences = "" } = req.body;

	if (!title) {
		return res.status(400).json({ error: "Title is required" });
	}

	// generate a prompt
	const prompt = buildPrompt(title, risks, disability, preferences);

	try {
		const completion = await ChatGPT.invoke([{ role: "user", content: prompt }]);

		const htmlSteps = completion?.content;

		sendResponse(res, {
			statusCode: 200,
			success: true,
			message: "Successfully generated actions steps",
			data: { steps: htmlSteps }
		});
	} catch (err) {
		console.error("OpenAI Error:", err);

		sendResponse(res, {
			statusCode: 500,
			success: true,
			message: "Failed to generate action steps"
		});
	}
});

module.exports = {
	generateActionSteps
};
