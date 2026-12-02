const axios = require('axios');
const { OpenAI } = require('openai');
const env = require('../../../config/env');
const models = require('../config/models');
const logger = require('../../../common/utils/logger');

const openaiApiKey = env.openaiApiKey || process.env.OPENAI_API_KEY;

const openai = new OpenAI({
  apiKey: openaiApiKey || 'dummy_key_to_prevent_sdk_crash',
  baseURL: 'https://api.openai.com/v1'
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Executes a function with exponential backoff retry for rate limits or server errors.
 */
const invokeWithRetry = async (fn, task, model, maxRetries = 3, baseDelay = 1000) => {
  let attempt = 0;
  while (attempt < maxRetries) {
    try {
      return await fn();
    } catch (err) {
      attempt++;
      if (attempt >= maxRetries) {
        throw err;
      }
      
      const status = err.status || err.statusCode || (err.response && err.response.status);
      const isRateLimit = status === 429 || (err.message && err.message.includes('429'));
      const isServerError = (status >= 500 && status < 600) || (err.message && err.message.includes('500'));
      
      if (isRateLimit || isServerError) {
        const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000;
        logger.warn(
          `LLM call failed, retrying attempt ${attempt}...`,
          err,
          { task, model, attempt, delayMs: Math.round(delay) }
        );
        await sleep(delay);
      } else {
        // For other client errors (e.g. 400, 401, 403), fail immediately
        throw err;
      }
    }
  }
};

/**
 * Invokes the model router for a specific task, using primary and fallback configurations.
 * @param {string} task The name of the task (e.g. 'clarification')
 * @param {object} input Contains system and prompt messages
 * @param {object} options Options like temperature, quality, size, etc.
 */
const invoke = async (task, input, options = {}) => {
  const taskConfig = models.tasks[task] || {
    primary: { provider: 'openai', model: 'gpt-4o-mini' }
  };

  const primaryModel = taskConfig.primary.model;
  const fallbackModel = taskConfig.fallback?.model;
  const systemPrompt = input.system || '';
  const userPrompt = input.prompt || '';

  // If apiKey is dummy/missing, enter stub/mock mode
  if (!openaiApiKey) {
    logger.warn('[Model Router] OPENAI_API_KEY is missing. Using mock/stub mode.', null, { task, primaryModel });
    if (task === 'clarification') {
      return {
        text: JSON.stringify([
          {
            id: 'q_industry',
            field: 'industry',
            question: 'What industry does your business operate in?',
            type: 'text'
          }
        ])
      };
    }
    if (task === 'pillar_extraction') {
      return {
        text: JSON.stringify({
          industry: 'Spiritual Jewelry',
          brand_tone: 'Calm',
          segment_name: 'Busy Moms',
          usps: ['Handcrafted spiritual brass and copper bracelets for grounding']
        })
      };
    }
    if (task === 'image_generation') {
      return {
        text: 'mock_base64_string_representing_generated_image',
        b64_json: 'mock_base64_string_representing_generated_image'
      };
    }
    if (task === 'image_preprocessing') {
      return {
        text: 'Uploaded corporate background matching theme colors. Main subject: modern minimalist office space. Style: Clean.'
      };
    }
    return { text: 'Mock response text' };
  }

  const messages = [];
  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt });
  }

  if (task === 'image_preprocessing' && input.imageUrl) {
    messages.push({
      role: 'user',
      content: [
        { type: 'text', text: userPrompt },
        {
          type: 'image_url',
          image_url: {
            url: input.imageUrl
          }
        }
      ]
    });
  } else {
    messages.push({ role: 'user', content: userPrompt });
  }

  const executeCall = async (model) => {
    if (task === 'image_generation') {
      const response = await openai.images.generate({
        model,
        prompt: userPrompt,
        n: 1,
        size: options.size || '1024x1024',
        quality: options.quality || 'high'
      });

      let b64 = response.data[0].b64_json;
      const url = response.data[0].url;

      // If response came as URL, download and convert to base64
      if (!b64 && url) {
        logger.info('[Model Router] Downloading image from URL and converting to base64...');
        const imageResponse = await axios.get(url, { responseType: 'arraybuffer' });
        b64 = Buffer.from(imageResponse.data, 'binary').toString('base64');
      }

      const result = {
        text: b64 || url,
        b64_json: b64,
        url: url,
        usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 }
      };

      logger.info('[Model Router Telemetry] Image generation completed successfully', {
        task,
        model
      });

      return result;
    }

    const response = await openai.chat.completions.create({
      model,
      messages,
      temperature: options.temperature !== undefined ? options.temperature : 0.2,
      response_format: options.response_format || undefined
    });

    const result = {
      text: response.choices[0].message.content,
      usage: response.usage
    };

    // Emit structured token-usage telemetry
    logger.info('[Model Router Telemetry] LLM task completed successfully', {
      task,
      model,
      usage: response.usage ? {
        prompt_tokens: response.usage.prompt_tokens,
        completion_tokens: response.usage.completion_tokens,
        total_tokens: response.usage.total_tokens
      } : null
    });

    return result;
  };

  try {
    // Attempt execution with the primary model configuration
    const fnPrimary = () => executeCall(primaryModel);
    return await invokeWithRetry(fnPrimary, task, primaryModel, options.maxRetries || 3, options.baseDelay || 1000);
  } catch (primaryError) {
    if (fallbackModel) {
      logger.warn(
        `Primary model execution failed. Transitioning to fallback model: ${fallbackModel}`,
        primaryError,
        { task, primaryModel, fallbackModel }
      );
      // Attempt execution with the fallback model configuration
      const fnFallback = () => executeCall(fallbackModel);
      return await invokeWithRetry(fnFallback, task, fallbackModel, options.maxRetries || 3, options.baseDelay || 1000);
    }
    // No fallback configured, propagate original primary error
    logger.error(`Primary model execution failed and no fallback is configured`, primaryError, { task, primaryModel });
    throw primaryError;
  }
};

module.exports = {
  invoke
};
