const axios = require('axios');
const { OpenAI } = require('openai');
const modelRouter = require('./model-router');
const env = require('../../../config/env');

const openaiApiKey = env.openaiApiKey || process.env.OPENAI_API_KEY;

const checkContentSafety = async (text) => {
  if (!text || !openaiApiKey) return;
  try {
    const openai = new OpenAI({
      apiKey: openaiApiKey,
      baseURL: 'https://api.openai.com/v1'
    });
    const moderation = await openai.moderations.create({ input: text });
    if (moderation.results[0].flagged) {
      throw new Error('Content safety check failed. The input text violates safety guidelines.');
    }
  } catch (err) {
    if (err.message.includes('safety')) {
      throw err;
    }
    console.warn('[Image Preprocessor] Content safety API call failed:', err.message);
  }
};

const preprocessImage = async (state) => {
  console.log('[Image Preprocessor Node] Validating image and extracting visual context...');

  const imageUrl = state.user_input?.image_url;
  if (!imageUrl) {
    throw new Error('No image URL provided for preprocessing.');
  }

  // 1. Perform safety check on prompt text first
  const promptText = state.user_input?.raw_text || '';
  await checkContentSafety(promptText);

  // 2. HTTP HEAD request to check dimensions/format/size
  try {
    const response = await axios.head(imageUrl);
    const contentType = response.headers['content-type'] || '';
    const contentLength = response.headers['content-length'];

    // Validate image format
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!allowedTypes.includes(contentType.toLowerCase())) {
      throw new Error(`Invalid image format: ${contentType}. Allowed formats are PNG, JPG, WEBP.`);
    }

    // Validate image size (< 10 MB)
    if (contentLength) {
      const sizeBytes = parseInt(contentLength, 10);
      const maxSize = 10 * 1024 * 1024;
      if (sizeBytes > maxSize) {
        throw new Error(`Image file size exceeds the 10 MB limit. Size: ${(sizeBytes / 1024 / 1024).toFixed(2)} MB.`);
      }
    }
  } catch (err) {
    if (err.message.includes('format') || err.message.includes('size')) {
      throw err;
    }
    throw new Error(`Failed to validate image from URL: ${err.message}`);
  }

  // 3. Extract visual context via vision model
  const system = 'You are a professional designer analyzing an uploaded image for a campaign.';
  const prompt = 'Analyze this image and describe the subject, primary brand colors used, visual style (e.g. minimalist, corporate, photographic), and overall theme. Keep the description under 100 words.';

  let resultText = '';
  let usage = null;
  try {
    const modelResult = await modelRouter.invoke('image_preprocessing', {
      system,
      prompt,
      imageUrl
    });
    resultText = modelResult.text;
    usage = modelResult.usage;
  } catch (err) {
    console.error('[Image Preprocessor Node] vision LLM invocation failed:', err);
    throw err;
  }

  const promptTokens = usage?.prompt_tokens || 0;
  const completionTokens = usage?.completion_tokens || 0;
  const cost = promptTokens * 0.000005 + completionTokens * 0.000015;

  return {
    preprocessed_image_description: resultText,
    prompt_tokens: promptTokens,
    completion_tokens: completionTokens,
    total_tokens: usage?.total_tokens || 0,
    total_cost_usd: cost
  };
};

module.exports = {
  preprocessImage
};
