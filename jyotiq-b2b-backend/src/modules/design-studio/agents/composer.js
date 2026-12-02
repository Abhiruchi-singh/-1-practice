const designStudioRepository = require('../design-studio.repository');

const composeTemplate = async (state) => {
  console.log('[Composer Node] Formatting assets into standard composed template structure...');
  
  const executionTimeMs = state.start_time ? (Date.now() - state.start_time) : 0;

  const composed = {
    header: null,
    body: state.text_body || 'Campaign Body Text Placeholder',
    footer: state.footer_hints || [],
    media: state.image_url ? {
      type: 'image',
      url: state.image_url,
      alt_text: 'Campaign main banner image'
    } : null,
    metadata: {
      business_id: state.business_profile_id,
      thread_uuid: state.thread_uuid,
      scenario_type: state.input_type,
      brand_pillars: state.pillars || {},
      generated_at: new Date().toISOString(),
      performance: {
        execution_time_ms: executionTimeMs,
        prompt_tokens: state.prompt_tokens || 0,
        completion_tokens: state.completion_tokens || 0,
        total_tokens: state.total_tokens || 0,
        estimated_cost_usd: Number(Number(state.total_cost_usd || 0).toFixed(6))
      }
    }
  };

  // Sync to database
  await designStudioRepository.saveGeneratedAsset({
    threadUuid: state.thread_uuid,
    assetType: 'composed',
    textBody: composed.body,
    footerHints: composed.footer,
    imageUrl: composed.media?.url || null,
    imagePromptText: 'Campaign graphic design banner',
    optimizedTextPrompt: state.optimized_text_prompt || null,
    optimizedImagePrompt: state.optimized_image_prompt || null,
    version: (state.retry_count || 0) + 1
  });

  await designStudioRepository.updateComposedTemplate(state.thread_uuid, composed);
  await designStudioRepository.updateThreadStatus(state.thread_uuid, 'review');

  return {
    composed_template: composed,
    status: 'review'
  };
};

module.exports = {
  composeTemplate
};
