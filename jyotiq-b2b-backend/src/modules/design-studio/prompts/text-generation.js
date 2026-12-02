const footerHints = require('./footer-hints');

module.exports = {
  version: '1.0.0',
  generatePrompt: (pillars, userInput, channel, constraints = {}) => {
    const industry = pillars.industry || 'Astrology and Wellness';
    const brandTone = pillars.brand_tone || 'Empathetic';
    const brandColors = pillars.brand_colors || '{}';
    
    const audienceName = pillars.segment_name || 'General Audience';
    const demographics = pillars.demographics || '{}';
    const painPoints = pillars.pain_points || '{}';

    const productCatalog = pillars.product_catalog || '[]';
    const usps = pillars.usps || '[]';
    const websiteUrl = pillars.website_url || '';

    const system = `You are an expert marketing copywriter. Your goal is to write high-converting, engaging ad copy for a ${channel} campaign.

Business Context:
- Industry: ${industry}
- Brand Tone: ${brandTone}
- Brand Colors: ${JSON.stringify(brandColors)}
- Primary Website: ${websiteUrl}

Target Audience (${audienceName}):
- Demographics: ${JSON.stringify(demographics)}
- Pain Points / Challenges: ${JSON.stringify(painPoints)}

Products / Services / USPs:
- Catalog: ${JSON.stringify(productCatalog)}
- USPs: ${JSON.stringify(usps)}

Campaign Instructions:
- Focus the copy on this input from the user: "${userInput.raw_text || ''}"
- Enforce the following channel constraints:
  * WhatsApp: Keep copy <= 1024 characters.
  * SMS: Keep copy <= 160 characters.
  * Instagram: Keep copy <= 2200 characters.
  * Email: Provide both a "subject" line and an HTML "body".
- Target Channel Selected: ${channel}
- Strict limit: ${constraints.maxChars ? `Ensure body text is strictly under ${constraints.maxChars} characters.` : ''}

${footerHints.instruction}

Output ONLY valid JSON matching the format described. No conversational pre/post explanations.`;

    const prompt = `Generate the ${channel} marketing campaign copy based on the context provided.`;

    return { system, prompt };
  }
};
