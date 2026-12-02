const modelRouter = require('./model-router');
const textGenPrompt = require('../prompts/text-generation');
const designStudioRepository = require('../design-studio.repository');
const { REGISTERED_KEYS } = require('../config/registry');

// Safe JSON parser and clean text extractor
const parseJSONSafely = (text) => {
  if (!text) return null;
  try {
    let cleanText = text.trim();
    if (cleanText.startsWith('```')) {
      const match = cleanText.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
      if (match) {
        cleanText = match[1];
      }
    }
    return JSON.parse(cleanText.trim());
  } catch (e) {
    return null;
  }
};

const generateText = async (state) => {
  console.log('[Text Generator Node] Generating campaign ad copy text and footer hints...');

  const pillars = state.pillars || {};
  const userInput = state.user_input || {};
  const channel = userInput.channel || 'whatsapp';
  
  // 1. Generate prompt using prompts/text-generation.js
  const constraints = {};
  if (channel === 'whatsapp') constraints.maxChars = 1024;
  if (channel === 'sms') constraints.maxChars = 160;
  if (channel === 'instagram') constraints.maxChars = 2200;

  const promptObj = textGenPrompt.generatePrompt(pillars, userInput, channel, constraints);

  let result = null;
  let parsed = null;
  let promptTokens = 0, completionTokens = 0, totalTokens = 0;

  try {
    // 2. Invoke Model Router (checking both .content and .text for safety)
    result = await modelRouter.invoke('text_generation', promptObj);
    const rawText = result ? (result.content || result.text || '') : '';
    parsed = parseJSONSafely(rawText);
    if (result.usage) {
      promptTokens += result.usage.prompt_tokens || 0;
      completionTokens += result.usage.completion_tokens || 0;
      totalTokens += result.usage.total_tokens || 0;
    }

    // 3. Retry once if JSON parsing fails
    if (!parsed) {
      console.log('[Text Generator Node] JSON parsing failed. Retrying with corrective prompt...');
      const correctivePrompt = {
        system: `${promptObj.system}\n\nWARNING: Your previous output did not conform to the required JSON schema or failed to parse. You MUST output ONLY valid JSON matching this schema:
{
  "text_body": "Your generated marketing ad copy here",
  "footer_hints": [
    { "key": "cta_buy_now", "label": "Buy Now", "url": "[https://example.com/buy](https://example.com/buy)" }
  ]
}`,
        prompt: `Please correct and re-generate the campaign copy for ${channel}. Previous output was: \n"${rawText}"`
      };
      
      const retryResult = await modelRouter.invoke('text_generation', correctivePrompt);
      const retryRawText = retryResult ? (retryResult.content || retryResult.text || '') : '';
      parsed = parseJSONSafely(retryRawText);
      if (retryResult.usage) {
        promptTokens += retryResult.usage.prompt_tokens || 0;
        completionTokens += retryResult.usage.completion_tokens || 0;
        totalTokens += retryResult.usage.total_tokens || 0;
      }
    }
  } catch (err) {
    console.error('[Text Generator Node] Error invoking model router:', err);
    throw err;
  }

  if (!parsed || typeof parsed !== 'object') {
    const errorMsg = 'Failed to parse valid JSON from LLM text generator after retry.';
    console.error(`[Text Generator Node] ${errorMsg}`);
    throw new Error(errorMsg);
  }

  let textBody = parsed.text_body || '';
  let footerHints = parsed.footer_hints || [];

  // 4. Validate and sanitize footer hints against the registry
  if (Array.isArray(footerHints)) {
    footerHints = footerHints
      .filter(hint => hint && REGISTERED_KEYS.includes(hint.key))
      .map(hint => {
        const sanitized = {
          key: hint.key,
          label: (hint.label || '').substring(0, 20)
        };
        if (hint.url) sanitized.url = hint.url;
        if (hint.phone) sanitized.phone = hint.phone;
        return sanitized;
      });
  } else {
    footerHints = [];
  }

  // 5. Apply channel-aware formatting & constraints
  let emailSubject = '';

  // CRITICAL FIX: Explicitly enforce textBody to be a primitive string layout 
  if (typeof textBody !== 'string') {
    textBody = typeof textBody === 'object' ? JSON.stringify(textBody) : String(textBody || '');
  }

  if (channel === 'whatsapp') {
    // Slice body copy to 1024 characters
    if (textBody.length > 1024) {
      textBody = textBody.substring(0, 1024);
    }
    // Map footer hints to interactive button objects
    footerHints = footerHints.map(hint => ({
      type: hint.url ? 'url' : 'reply',
      text: hint.label,
      id: hint.key,
      url: hint.url || null
    }));
  } else if (channel === 'sms') {
    // Append footer hints as URLs to the body copy
    if (footerHints.length > 0) {
      const urls = footerHints
        .filter(hint => hint.url)
        .map(hint => `${hint.label}: ${hint.url}`)
        .join('\n');
      if (urls) {
        textBody = `${textBody}\n${urls}`;
      }
    }
    // Slice body copy to 160 characters
    if (textBody.length > 160) {
      textBody = textBody.substring(0, 160);
    }
  } else if (channel === 'email') {
    // Split subject line and body copy
    // We expect the LLM to output "Subject: ...\n[HTML Body]" in text_body
    const match = textBody.match(/^Subject:\s*(.*?)\n+([\s\S]*)/i);
    if (match) {
      emailSubject = match[1].trim();
      textBody = match[2].trim();
    } else {
      // Fallback: split safely by first line
      const lines = textBody.split('\n');
      emailSubject = lines[0] ? lines[0].replace(/^Subject:\s*/i, '').trim() : 'No Subject';
      textBody = lines.slice(1).join('\n').trim();
    }
  } else if (channel === 'instagram') {
    // Slice body copy to 2200 characters
    if (textBody.length > 2200) {
      textBody = textBody.substring(0, 2200);
    }
  }

  // 6. Save generated text asset to database
  await designStudioRepository.saveGeneratedAsset({
    threadUuid: state.thread_uuid,
    assetType: 'text',
    textBody: textBody,
    footerHints: footerHints,
    optimizedTextPrompt: promptObj.system + '\n\n' + promptObj.prompt,
    version: (state.retry_count || 0) + 1
  });

  const cost = promptTokens * 0.000005 + completionTokens * 0.000015;

  return {
    text_body: textBody,
    footer_hints: footerHints,
    email_subject: emailSubject,
    prompt_tokens: promptTokens,
    completion_tokens: completionTokens,
    total_tokens: totalTokens,
    total_cost_usd: cost
  };
};

module.exports = {
  generateText
};