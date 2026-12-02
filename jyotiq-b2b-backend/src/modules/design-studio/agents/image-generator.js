const { OpenAI } = require('openai');
const modelRouter = require('./model-router');
const cdnService = require('../../../integrations/cdn/cdn.service');
const designStudioRepository = require('../design-studio.repository');
const env = require('../../../config/env');

const openaiApiKey = env.openaiApiKey || process.env.OPENAI_API_KEY;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const checkContentSafety = async (text) => {
  if (!text || !openaiApiKey) return;
  try {
    const openai = new OpenAI({
      apiKey: openaiApiKey,
      baseURL: 'https://api.openai.com/v1'
    });
    const moderation = await openai.moderations.create({ input: text });
    if (moderation.results[0].flagged) {
      throw new Error('Content safety check failed. The image prompt violates safety guidelines.');
    }
  } catch (err) {
    if (err.message.includes('safety')) {
      throw err;
    }
    console.warn('[Image Generator] Content safety API call failed:', err.message);
  }
};

const generateImage = async (state) => {
  console.log('[Image Generator Node] Generating visual assets...');

  const imagePrompt = state.optimized_image_prompt;
  if (!imagePrompt) {
    console.log('[Image Generator Node] No optimized image prompt found. Skipping image generation.');
    return {};
  }

  // 1. Perform safety check on prompt text first
  await checkContentSafety(imagePrompt);

  let attempt = 0;
  const maxAttempts = 3;
  let baseDelay = 1000;

  while (attempt < maxAttempts) {
    try {
      attempt++;
      console.log(`[Image Generator Node] Invoking DALL-E (attempt ${attempt}/${maxAttempts})...`);

      // 2. Invoke Model Router for DALL-E 3 image generation
      const result = await modelRouter.invoke(
        'image_generation',
        { prompt: imagePrompt },
        { quality: 'high' }
      );

      const base64Data = result.b64_json || result.text;
      if (!base64Data) {
        throw new Error('No image data returned from model router.');
      }

      // 3. Upload the generated image to Grovit CDN
      console.log('[Image Generator Node] Uploading generated image to Grovit CDN...');
      const uploadResult = await cdnService.uploadImage({ image: base64Data });
      const cdnUrl = uploadResult.url;

      if (!cdnUrl) {
        throw new Error('CDN upload did not return a valid URL.');
      }

      // 4. Save generated image asset to database
      await designStudioRepository.saveGeneratedAsset({
        threadUuid: state.thread_uuid,
        assetType: 'image',
        imageUrl: cdnUrl,
        optimizedImagePrompt: imagePrompt,
        version: (state.retry_count || 0) + 1
      });

      console.log('[Image Generator Node] Image generated and uploaded successfully:', cdnUrl);

      return {
        image_url: cdnUrl,
        total_cost_usd: 0.040
      };

    } catch (err) {
      console.error(`[Image Generator Node] Attempt ${attempt} failed:`, err.message);

      if (attempt >= maxAttempts) {
        console.warn(`[Image Generator Node] All image generation attempts failed. Falling back to placeholder image to allow campaign composition. Error: ${err.message}`);
        
        const fallbackUrl = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1024&auto=format&fit=crop';
        
        await designStudioRepository.saveGeneratedAsset({
          threadUuid: state.thread_uuid,
          assetType: 'image',
          imageUrl: fallbackUrl,
          optimizedImagePrompt: imagePrompt,
          version: (state.retry_count || 0) + 1
        });

        return {
          image_url: fallbackUrl,
          total_cost_usd: 0.000
        };
      }

      // Exponential backoff with jitter
      const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 1000;
      console.log(`[Image Generator Node] Sleeping for ${Math.round(delay)}ms before retry...`);
      await sleep(delay);
    }
  }
};

module.exports = {
  generateImage
};
