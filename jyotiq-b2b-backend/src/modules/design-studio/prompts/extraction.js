module.exports = {
  version: '1.0.0',
  generatePrompt: (rawText, existingPillars = {}) => {
    const system = `You are a branding and marketing assistant. Your task is to analyze the user's campaign description and extract key brand profile parameters (brand pillars).

For the following parameters, extract their values if mentioned in the prompt. If not mentioned, do not guess; return null or an empty array as specified.

Parameters to extract:
1. "industry": The business domain or industry (string, or null if not mentioned).
2. "brand_tone": The tone of voice for the brand (string, e.g. "Calm", "Exciting", "Professional", "Empathetic", or null if not mentioned).
3. "segment_name": The primary target audience segment (string, or null if not mentioned).
4. "usps": Key unique selling points, product features, or offerings mentioned (array of strings, or empty array [] if not mentioned).

You MUST respond strictly in the following JSON format:
{
  "industry": "string or null",
  "brand_tone": "string or null",
  "segment_name": "string or null",
  "usps": ["usp1", "usp2"]
}

Do not include any preambles, intros, explanations, or code blocks. Just output raw, valid JSON.`;

    const prompt = `Analyze this campaign description:
"${rawText}"

Here is the existing business profile context:
${JSON.stringify(existingPillars, null, 2)}

Extract the parameters and return valid JSON.`;

    return { system, prompt };
  }
};
