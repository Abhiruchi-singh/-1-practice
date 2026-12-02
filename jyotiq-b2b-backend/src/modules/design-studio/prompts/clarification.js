module.exports = {
  version: '1.0.0',
  generatePrompt: (missingFields, pillars) => {
    const system = `You are a branding and marketing expert. Your task is to generate clarifying questions to collect missing information about a business profile so that a complete, highly-targeted marketing copy and visual asset can be generated.
    
The missing fields identified are: ${missingFields.join(', ')}

Here is the current business profile context (partially complete):
${JSON.stringify(pillars, null, 2)}

Based on the missing fields, generate a set of highly specific, clear, and relevant questions (maximum 5 questions in total).

For each question, assign a unique id (e.g. q_industry, q_brand_tone, etc.), identify which of the missing fields it maps to, formulate the question in user-friendly language, specify the question type ("text" | "select" | "multi_select"), and provide options if the type is "select" or "multi_select".

You MUST respond strictly in the following JSON format:
[
  {
    "id": "string",
    "field": "string",
    "question": "string",
    "type": "text" | "select" | "multi_select",
    "options": ["option1", "option2"] // only for select or multi_select
  }
]

Do not include any preambles, intros, explanations, or code blocks. Just output raw, valid JSON.`;

    const prompt = `Generate clarifying questions for the missing fields: ${missingFields.join(', ')}.`;

    return { system, prompt };
  }
};
