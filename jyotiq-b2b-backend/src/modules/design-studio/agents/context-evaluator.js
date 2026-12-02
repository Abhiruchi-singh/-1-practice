const designStudioRepository = require('../design-studio.repository');
const { minimumChecklist } = require('../config/checklists');
const modelRouter = require('./model-router');
const clarificationPrompt = require('../prompts/clarification');
const extractionPrompt = require('../prompts/extraction');

// Helper to parse JSON values safely
const tryParseJSON = (val) => {
  if (!val) return null;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch (e) {
    return null;
  }
};

// Helper to check pillar completeness against the checklists config
const checkPillarCompleteness = (pillars) => {
  const missing = [];

  // 1. Business Profile
  const bpReq = minimumChecklist.business_profile.required;
  for (const field of bpReq) {
    if (!pillars[field] || (typeof pillars[field] === 'string' && !pillars[field].trim())) {
      missing.push(field);
    }
  }

  // 2. Audience Segments
  const asReq = minimumChecklist.audience_segments.required;
  let audienceOk = true;
  for (const field of asReq) {
    const val = pillars[field];
    if (!val) {
      audienceOk = false;
    } else if (typeof val === 'string') {
      if (!val.trim()) {
        audienceOk = false;
      } else if (field === 'demographics' || field === 'pain_points') {
        const parsed = tryParseJSON(val);
        if (!parsed || Object.keys(parsed).length === 0) {
          audienceOk = false;
        }
      }
    } else if (typeof val === 'object') {
      if (Object.keys(val).length === 0) {
        audienceOk = false;
      }
    }
  }
  if (!audienceOk) {
    missing.push('audience_segments');
  }

  // 3. Business Details
  let hasBusinessDetails = false;
  const bdAny = minimumChecklist.business_details.required_any;
  for (const field of bdAny) {
    const val = pillars[field];
    if (val) {
      if (typeof val === 'string' && val.trim()) {
        const parsed = tryParseJSON(val);
        if (Array.isArray(parsed) && parsed.length > 0) {
          hasBusinessDetails = true;
          break;
        }
      } else if (Array.isArray(val) && val.length > 0) {
        hasBusinessDetails = true;
        break;
      }
    }
  }
  if (!hasBusinessDetails) {
    missing.push('product_catalog_or_usps');
  }

  return missing;
};

// Helper to convert snake_case DB columns to the camelCase repository parameters
const mapPillarsToRepositoryPayload = (pillars, tenantId) => {
  return {
    tenantId: tenantId,
    industry: pillars.industry || null,
    brandTone: pillars.brand_tone || pillars.brandTone || null,
    brandColors: pillars.brand_colors || pillars.brandColors || null,
    logoUrl: pillars.logo_url || pillars.logoUrl || null,
    defaultLanguage: pillars.default_language || pillars.defaultLanguage || 'en',
    
    segmentName: pillars.segment_name || pillars.segmentName || null,
    demographics: pillars.demographics || null,
    psychographics: pillars.psychographics || null,
    painPoints: pillars.pain_points || pillars.painPoints || null,
    preferredChannels: pillars.preferred_channels || pillars.preferredChannels || null,
    
    productCatalog: pillars.product_catalog || pillars.productCatalog || null,
    usps: pillars.usps || null,
    offers: pillars.offers || null,
    websiteUrl: pillars.website_url || pillars.websiteUrl || null,
    socialHandles: pillars.social_handles || pillars.socialHandles || null,
    
    pastCampaigns: pillars.past_campaigns || pillars.pastCampaigns || null,
    performanceMetrics: pillars.performance_metrics || pillars.performanceMetrics || null,
    contentCalendar: pillars.content_calendar || pillars.contentCalendar || null,
    
    preferredTemplates: pillars.preferred_templates || pillars.preferredTemplates || null,
    excludedTerms: pillars.excluded_terms || pillars.excludedTerms || null,
    imageStyle: pillars.image_style || pillars.imageStyle || null,
    brandGuidelinesUrl: pillars.brand_guidelines_url || pillars.brandGuidelinesUrl || null
  };
};

// Helper to generate static fallback questions from missing fields
const generateStaticQuestions = (missing) => {
  const questions = [];
  if (missing.includes('industry')) {
    questions.push({
      id: 'q_industry',
      field: 'industry',
      question: 'What industry does your business operate in?',
      type: 'text'
    });
  }
  if (missing.includes('brand_tone')) {
    questions.push({
      id: 'q_brand_tone',
      field: 'brand_tone',
      question: 'What tone of voice represents your brand (e.g. professional, exciting)?',
      type: 'select',
      options: ['Professional', 'Exciting', 'Empathetic', 'Authoritative']
    });
  }
  if (missing.includes('audience_segments')) {
    questions.push({
      id: 'q_audience',
      field: 'audience_segments',
      question: 'Who is your target audience or primary segment customer?',
      type: 'text'
    });
  }
  if (missing.includes('product_catalog_or_usps')) {
    questions.push({
      id: 'q_catalog',
      field: 'product_catalog_or_usps',
      question: 'Please list one or more products/services or key USPs to focus on.',
      type: 'text'
    });
  }
  return questions;
};

// Helper to parse and validate LLM question response
const parseAndValidateQuestions = (text) => {
  if (!text) return null;
  try {
    let cleanText = text.trim();
    if (cleanText.startsWith('```')) {
      const match = cleanText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (match) {
        cleanText = match[1];
      }
    }
    const parsed = JSON.parse(cleanText);
    if (!Array.isArray(parsed)) return null;

    const valid = parsed.every(q => {
      const hasRequired = q && typeof q.id === 'string' && typeof q.field === 'string' && typeof q.question === 'string' && typeof q.type === 'string';
      if (!hasRequired) return false;
      const validTypes = ['text', 'select', 'multi_select'];
      if (!validTypes.includes(q.type)) return false;
      if ((q.type === 'select' || q.type === 'multi_select') && !Array.isArray(q.options)) return false;
      return true;
    });

    return valid ? parsed : null;
  } catch (e) {
    return null;
  }
};

const evaluateContext = async (state) => {
  console.log('[Context Evaluator Node] Evaluating brand pillars completeness...');
  
  let pillars = { ...state.pillars };
  const answers = state.clarification_answers || [];
  const questions = state.clarifying_questions || [];
  let pillarsUpdated = false;
  let promptTokens = 0, completionTokens = 0, totalTokens = 0;

  // 1. First-time execution: extract pillars from raw campaign prompt
  if ((state.clarification_round || 0) === 0 && state.user_input && state.user_input.raw_text) {
    console.log('[Context Evaluator Node] Extracting brand pillars from campaign prompt...');
    try {
      const promptObj = extractionPrompt.generatePrompt(state.user_input.raw_text);
      const result = await modelRouter.invoke('pillar_extraction', promptObj);
      const extracted = tryParseJSON(result.text);
      if (result.usage) {
        promptTokens += result.usage.prompt_tokens || 0;
        completionTokens += result.usage.completion_tokens || 0;
        totalTokens += result.usage.total_tokens || 0;
      }
      
      if (extracted) {
        console.log('[Context Evaluator Node] Extracted brand pillars:', extracted);
        if (extracted.industry && extracted.industry.trim()) {
          pillars.industry = extracted.industry;
          pillarsUpdated = true;
        }
        if (extracted.brand_tone && extracted.brand_tone.trim()) {
          pillars.brand_tone = extracted.brand_tone;
          pillarsUpdated = true;
        }
        if (extracted.segment_name && extracted.segment_name.trim()) {
          pillars.segment_name = extracted.segment_name;
          pillars.demographics = JSON.stringify({ description: "Extracted from user prompt" });
          pillars.pain_points = JSON.stringify({ challenges: ["Extracted from user prompt"] });
          pillarsUpdated = true;
        }
        if (Array.isArray(extracted.usps) && extracted.usps.length > 0) {
          pillars.usps = JSON.stringify(extracted.usps);
          pillarsUpdated = true;
        }
      }
    } catch (err) {
      console.error('[Context Evaluator Node] Failed to extract brand pillars from prompt:', err);
    }
  }

  // 2. Ingest clarification answers and merge into pillars state
  if (answers.length > 0 && questions.length > 0) {
    console.log('[Context Evaluator Node] Ingesting clarification answers...');
    for (const ans of answers) {
      const q = questions.find(question => question.id === ans.question_id);
      if (!q) continue;

      const field = q.field;
      console.log(`[Context Evaluator Node] Mapping answer for question ${ans.question_id} to field ${field}`);
      
      if (field === 'industry') {
        pillars.industry = ans.answer;
        pillarsUpdated = true;
      } else if (field === 'brand_tone') {
        pillars.brand_tone = ans.answer;
        pillarsUpdated = true;
      } else if (field === 'audience_segments') {
        pillars.segment_name = ans.answer;
        // Pre-populate required segment context to satisfy future completeness check
        if (!pillars.demographics || (typeof pillars.demographics === 'string' && pillars.demographics.trim() === '')) {
          pillars.demographics = JSON.stringify({ description: "Populated from clarification" });
        }
        if (!pillars.pain_points || (typeof pillars.pain_points === 'string' && pillars.pain_points.trim() === '')) {
          pillars.pain_points = JSON.stringify({ challenges: ["Populated from clarification"] });
        }
        pillarsUpdated = true;
      } else if (field === 'product_catalog_or_usps') {
        try {
          const parsed = typeof ans.answer === 'string' ? JSON.parse(ans.answer) : ans.answer;
          pillars.usps = Array.isArray(parsed) ? JSON.stringify(parsed) : JSON.stringify([ans.answer]);
        } catch (e) {
          pillars.usps = JSON.stringify([ans.answer]);
        }
        pillarsUpdated = true;
      }
    }
  }

  // 3. Stateless context: we do not save updated pillars back to the database
  // to ensure different campaign threads remain independent and do not pollute context.

  // 4. Re-evaluate completeness on updated pillars
  const missing = checkPillarCompleteness(pillars);
  console.log('[Context Evaluator Node] Missing fields identified:', missing);

  const cost = promptTokens * 0.00000015 + completionTokens * 0.00000060;

  return {
    pillars,
    missing_fields: missing,
    prompt_tokens: promptTokens,
    completion_tokens: completionTokens,
    total_tokens: totalTokens,
    total_cost_usd: cost
  };
};

const routeClarification = (state) => {
  const missing = state.missing_fields || [];
  const round = state.clarification_round || 0;
  
  // Cap clarification rounds at 2 to prevent infinite loops
  if (missing.length > 0 && round < 2) {
    console.log('[Context Evaluator Node] Routing to clarification branch. Current round:', round);
    return 'clarify';
  }
  
  console.log('[Context Evaluator Node] Routing to prompt optimizer. Round count reached:', round);
  return 'proceed';
};

const generateQuestions = async (state) => {
  console.log('[Context Evaluator Node] Generating clarifying questions...');
  const missing = state.missing_fields || [];
  const pillars = state.pillars || {};
  let questions = null;
  let promptTokens = 0, completionTokens = 0, totalTokens = 0;

  try {
    // 1. Feed missing fields report to LLM
    const promptObj = clarificationPrompt.generatePrompt(missing, pillars);
    const result = await modelRouter.invoke('clarification', promptObj);
    if (result.usage) {
      promptTokens += result.usage.prompt_tokens || 0;
      completionTokens += result.usage.completion_tokens || 0;
      totalTokens += result.usage.total_tokens || 0;
    }
    
    questions = parseAndValidateQuestions(result.text);

    // 2. If validation fails, retry once with a corrective prompt
    if (!questions) {
      console.log('[Context Evaluator Node] LLM output validation failed. Retrying with corrective prompt...');
      const correctivePrompt = `Your previous output did not conform to the required JSON schema or failed to parse. Here was your output:
"${result.text}"

Please output ONLY the JSON array matching this format:
[
  {
    "id": "string",
    "field": "string",
    "question": "string",
    "type": "text" | "select" | "multi_select",
    "options": ["option1", "option2"]
  }
]`;
      const retryResult = await modelRouter.invoke('clarification', { system: promptObj.system, prompt: correctivePrompt });
      if (retryResult.usage) {
        promptTokens += retryResult.usage.prompt_tokens || 0;
        completionTokens += retryResult.usage.completion_tokens || 0;
        totalTokens += retryResult.usage.total_tokens || 0;
      }
      questions = parseAndValidateQuestions(retryResult.text);
    }
  } catch (error) {
    console.warn('[Context Evaluator Node] LLM invocation failed. Falling back to static questions.', error);
  }

  // 3. Fallback to static templated questions if LLM fails completely
  if (!questions) {
    console.log('[Context Evaluator Node] Fallback: Generating static questions.');
    questions = generateStaticQuestions(missing);
  }

  // 4. Slice questions to maximum of 5
  if (questions.length > 5) {
    questions = questions.slice(0, 5);
  }

  const newRound = (state.clarification_round || 0) + 1;

  // 5. Sync to database
  await designStudioRepository.updateThreadStatus(state.thread_uuid, 'clarifying');
  await designStudioRepository.saveClarification(state.thread_uuid, questions, state.clarification_answers);

  const cost = promptTokens * 0.00000015 + completionTokens * 0.00000060;

  return {
    status: 'clarifying',
    clarifying_questions: questions,
    clarification_round: newRound,
    prompt_tokens: promptTokens,
    completion_tokens: completionTokens,
    total_tokens: totalTokens,
    total_cost_usd: cost
  };
};

module.exports = {
  evaluateContext,
  routeClarification,
  generateQuestions
};
