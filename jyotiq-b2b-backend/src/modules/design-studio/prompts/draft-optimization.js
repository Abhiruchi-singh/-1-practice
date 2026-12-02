module.exports = {
  version: '1.0.0',
  generatePrompt: (pillars, draftText, channel) => {
    const industry = pillars.industry || '';
    const brandTone = pillars.brand_tone || '';

    const system = `You are a professional copywriter. A user has provided a draft message for a marketing campaign.
Your task is to optimize and refine this draft to make it more persuasive, improve the call-to-action (CTA), align it with the brand tone (${brandTone}) and industry (${industry}), while preserving the original user intent.

Original User Draft:
"${draftText}"

Target Channel: ${channel}

Optimize the copy, apply channel character limits if applicable, and refine the vocabulary. Keep the message clear and punchy.

Output ONLY a JSON matching:
{
  "optimized_draft": "Your refined marketing copy here"
}`;

    const prompt = `Optimize the following draft: "${draftText}" for channel: ${channel}.`;

    return { system, prompt };
  }
};
