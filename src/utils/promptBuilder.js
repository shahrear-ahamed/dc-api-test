const buildPrompt = (title, risks, disability, preferences) => {
	return `
  Participant Goal: ${title}
  Risks: ${risks.length ? risks.join(", ") : "None"}
  Disability: ${disability || "None"}
  Preferences: ${preferences || "None"}
  
  Provide a structured list of actionable steps in valid HTML format (e.g., <ol><li>...</li></ol>) You are an NDIS support planning expert.Based on the following participant profile, generate clear, practical, and achievable actionable steps to help the participant work towards their goal.\n\nInclude: \n1.Steps the support worker and participant can do together.\n2.Steps the participant can do independently if possible.\n3.Any relevant mainstream or community supports that should be involved.\n\nThe steps should be aligned with the participant’s disability, risks, and preferences, and written in a supportive, easy - to - understand tone.Avoid jargon.Be person - centred.\n\nParticipant Profile: \nDisability: { disability } \nRisks: { risks } \nPreferences: { preferences } \nGoal: { goal } \n\nRespond with a numbered list of actions grouped under clear headings(e.g., 'With Support Worker', 'With Participant', 'With Mainstream Supports'. for better response i use @langchain/openai so according to this result give me the html format.
  `.trim();
};

module.exports = buildPrompt;
