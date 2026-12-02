module.exports = {
  tasks: {
    text_generation: {
      primary: { provider: 'openai', model: 'gpt-4o' },
      fallback: { provider: 'openai', model: 'gpt-4o-mini' }
    },
    image_prompt_generation: {
      primary: { provider: 'openai', model: 'gpt-4o' },
      fallback: { provider: 'openai', model: 'gpt-4o-mini' }
    },
    image_generation: {
      primary: { provider: 'openai', model: 'gpt-image-2' },
      fallback: { provider: 'openai', model: 'gpt-image-2' }
    },
    clarification: {
      primary: { provider: 'openai', model: 'gpt-4o-mini' },
      fallback: { provider: 'openai', model: 'gpt-4o' }
    },
    image_preprocessing: {
      primary: { provider: 'openai', model: 'gpt-4o' },
      fallback: { provider: 'openai', model: 'gpt-4o-mini' }
    },
    draft_optimization: {
      primary: { provider: 'openai', model: 'gpt-4o' },
      fallback: { provider: 'openai', model: 'gpt-4o-mini' }
    },
    pillar_extraction: {
      primary: { provider: 'openai', model: 'gpt-4o-mini' },
      fallback: { provider: 'openai', model: 'gpt-4o' }
    }
  }
};
