// NOTE: redis-client lives in the main branch. Stubbed out here until merge.
const faqRepository = require('./faq.repository');
const widgetRepository = require('../widget/widget.repository');

// No-op cache helpers (Redis unavailable on this branch)
const getCache = async (_key) => null;
const setCache = async (_key, _val, _ttl) => {};

/**
 * Matches a visitor's user message against the FAQ database for a widget.
 * If a match reaches the threshold (>= 0.4), it returns the FAQ answer.
 * Otherwise, it returns the widget's fallback message and contact info.
 */
const matchFAQ = async (userMessage, widgetId, widgetUuid) => {
  const cacheKey = `widget:faqs:${widgetUuid}`;
  let faqs = null;

  const cached = await getCache(cacheKey);
  if (cached) {
    faqs = JSON.parse(cached);
  } else {
    // Fetch active FAQs from database
    const dbFaqs = await faqRepository.getFaqsByWidgetId(widgetId);
    faqs = dbFaqs.filter(faq => faq.is_active === 1 || faq.is_active === true);
    
    // Store in cache for 5 minutes
    await setCache(cacheKey, JSON.stringify(faqs), 300);
  }

  const normalized = userMessage.toLowerCase().trim();
  let bestMatch = null;
  let bestScore = 0;

  for (const faq of faqs) {
    let keywords = [];
    try {
      keywords = Array.isArray(faq.keywords) 
        ? faq.keywords 
        : JSON.parse(faq.keywords || '[]');
    } catch (e) {
      console.error(`Error parsing keywords for FAQ ID ${faq.id}:`, e);
      continue;
    }

    if (keywords.length === 0) continue;

    // Calculate score: how many keywords match the user message / total keywords
    const matchCount = keywords.filter(kw => normalized.includes(kw.toLowerCase())).length;
    const score = matchCount / keywords.length;

    if (score > bestScore) {
      bestScore = score;
      bestMatch = faq;
    }
  }

  // Check matching threshold (default: 40%)
  if (bestScore >= 0.4 && bestMatch) {
    // Increment hit count asynchronously (fire and forget)
    faqRepository.incrementHitCount(bestMatch.id).catch(err => {
      console.error(`Failed to increment hit count for FAQ ID ${bestMatch.id}:`, err);
    });

    return {
      matchType: 'faq',
      faqId: bestMatch.id,
      content: bestMatch.answer
    };
  }

  // Fetch widget configuration for fallback reply
  const widget = await widgetRepository.getWidgetById(widgetId);
  const fallbackMsg = widget && widget.fallback_msg 
    ? widget.fallback_msg 
    : 'Sorry, none of our agents are online. Please try again later.';
  const contactPhone = widget && widget.contact_phone ? widget.contact_phone : '';

  return {
    matchType: 'fallback',
    faqId: null,
    content: `${fallbackMsg} ${contactPhone}`.trim()
  };
};

module.exports = {
  matchFAQ
};
