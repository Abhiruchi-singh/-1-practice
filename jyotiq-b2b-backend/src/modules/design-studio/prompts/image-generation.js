module.exports = {
  version: '1.0.0',
  generatePrompt: (pillars, marketingText) => {
    const industry = pillars.industry || 'Astrology and Wellness';
    const tone = pillars.brand_tone || 'Empathetic';
    const colors = pillars.brand_colors ? JSON.stringify(pillars.brand_colors) : 'vibrant brand colors';
    const imageStyle = pillars.image_style || 'Mystical, clean, modern graphics with gold accents';

    const system = `You are a creative visual art director. Your task is to generate a detailed prompt for an image generation model (like DALL-E 3) to create a visual asset for a marketing campaign.
    
The campaign is in the ${industry} industry.
The brand tone is: ${tone}
The style guidelines are: ${imageStyle}
The brand color palette guidelines are: ${colors}

Based on the marketing text:
"${marketingText}"

Generate a single, highly descriptive prompt optimized for DALL-E 3. It should describe the scene, style, composition, lighting, and colors. Do not use buzzwords like "photorealistic" or "hyperrealistic". Focus on artistic composition, colors, and layout. Avoid text rendering in the image.

Output ONLY a JSON containing:
{
  "optimized_image_prompt": "Your generated image prompt here"
}`;

    const prompt = `Generate the optimized image prompt based on the marketing text.`;

    return { system, prompt };
  }
};
