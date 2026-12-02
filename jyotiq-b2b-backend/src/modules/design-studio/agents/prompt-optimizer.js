const optimizePrompt = async (state) => {
  console.log('[Prompt Optimizer Node] Compiling brand guidelines and creating optimized prompts...');
  
  const pillars = state.pillars || {};
  const industry = pillars.industry || 'Astrology & Wellness';
  const tone = pillars.brand_tone || 'Empathetic';
  
  const textPrompt = `Generate ad copy for a campaign in the ${industry} industry. Tone must be ${tone}. CTAs should target high conversion. User input reference: "${state.user_input?.raw_text || ''}".`;
  const imagePrompt = `Visual marketing asset representing ${industry} with brand colors. Output should use colors and styling rules matching tone: ${tone}. Campaign Concept: "${state.user_input?.raw_text || ''}".`;

  return {
    optimized_text_prompt: textPrompt,
    optimized_image_prompt: imagePrompt
  };
};

module.exports = {
  optimizePrompt
};
