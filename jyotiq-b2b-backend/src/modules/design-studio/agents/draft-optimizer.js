const modelRouter = require('./model-router');
const draftOptPrompt = require('../prompts/draft-optimization');
const designStudioRepository = require('../design-studio.repository');

// Safe JSON parser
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

const optimizeDraft = async (state) => {
  console.log('[Draft Optimizer Node] Refactoring user draft for maximum performance...');

  const pillars = state.pillars || {};
  const userInput = state.user_input || {};
  const draftText = userInput.raw_text || '';
  const channel = userInput.channel || 'whatsapp';

  // 1. Generate prompt using prompts/draft-optimization.js
  const promptObj = draftOptPrompt.generatePrompt(pillars, draftText, channel);

  let result = null;
  let parsed = null;
  let promptTokens = 0, completionTokens = 0, totalTokens = 0;

  try {
    // 2. Invoke Model Router
    result = await modelRouter.invoke('draft_optimization', promptObj);
    parsed = parseJSONSafely(result.text);
    if (result.usage) {
      promptTokens += result.usage.prompt_tokens || 0;
      completionTokens += result.usage.completion_tokens || 0;
      totalTokens += result.usage.total_tokens || 0;
    }

    // 3. Retry once if JSON parsing fails
    if (!parsed) {
      console.log('[Draft Optimizer Node] JSON parsing failed. Retrying with corrective prompt...');
      const correctivePrompt = {
        system: `${promptObj.system}\n\nWARNING: Your previous output did not conform to the required JSON schema or failed to parse. You MUST output ONLY valid JSON matching this schema:
{
  "optimized_draft": "Your refined marketing copy here"
}`,
        prompt: `Please correct and re-optimize the draft for ${channel}. Previous output was: \n"${result.text}"`
      };

      const retryResult = await modelRouter.invoke('draft_optimization', correctivePrompt);
      parsed = parseJSONSafely(retryResult.text);
      if (retryResult.usage) {
        promptTokens += retryResult.usage.prompt_tokens || 0;
        completionTokens += retryResult.usage.completion_tokens || 0;
        totalTokens += retryResult.usage.total_tokens || 0;
      }
    }
  } catch (err) {
    console.error('[Draft Optimizer Node] Error invoking model router:', err);
    throw err;
  }

  if (!parsed || typeof parsed !== 'object' || !parsed.optimized_draft) {
    const errorMsg = 'Failed to parse valid JSON with optimized_draft from LLM draft optimizer after retry.';
    console.error(`[Draft Optimizer Node] ${errorMsg}`);
    throw new Error(errorMsg);
  }

  let textBody = parsed.optimized_draft || '';
  let emailSubject = '';

  // 4. Apply channel-aware character limits & formatting
  if (channel === 'whatsapp') {
    if (textBody.length > 1024) {
      textBody = textBody.substring(0, 1024);
    }
  } else if (channel === 'sms') {
    if (textBody.length > 160) {
      textBody = textBody.substring(0, 160);
    }
  } else if (channel === 'email') {
    // Split subject line and body copy if present
    const match = textBody.match(/^Subject:\s*(.*?)\n+([\s\S]*)/i);
    if (match) {
      emailSubject = match[1].trim();
      textBody = match[2].trim();
    } else {
      // Fallback: split by first line
      const lines = textBody.split('\n');
      emailSubject = lines[0].replace(/^Subject:\s*/i, '').trim();
      textBody = lines.slice(1).join('\n').trim();
    }
  } else if (channel === 'instagram') {
    if (textBody.length > 2200) {
      textBody = textBody.substring(0, 2200);
    }
  }

  // 5. Save generated text asset to database
  await designStudioRepository.saveGeneratedAsset({
    threadUuid: state.thread_uuid,
    assetType: 'text',
    textBody: textBody,
    footerHints: [],
    optimizedTextPrompt: promptObj.system + '\n\n' + promptObj.prompt,
    version: (state.retry_count || 0) + 1
  });

  const cost = promptTokens * 0.000005 + completionTokens * 0.000015;

  return {
    text_body: textBody,
    email_subject: emailSubject,
    prompt_tokens: promptTokens,
    completion_tokens: completionTokens,
    total_tokens: totalTokens,
    total_cost_usd: cost
  };
};

module.exports = {
  optimizeDraft
};
