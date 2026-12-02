/**
 * AI Campaign Calling — isolated MVP module.
 * Public API for the rest of the app: import only from this barrel.
 */
export { canUseAiCalling } from './access/canUseAiCalling.js';
export { AI_CALLING_ALLOWED_EMAILS } from './access/aiCallingAllowlist.js';
export { VOICE_AGENT_ID, VOICE_AGENT_NAME } from './access/voiceAgentHardcode.js';
export { buildOfferOneLinerFromCampaignMessage } from './mappers/buildOfferOneLinerFromCampaignMessage.js';
export { listFollowupJobs, getFollowupJob, getFollowupJobResults, createFollowupJob } from './api/voiceAgentEndpoints.js';
export { default as AiCallingFeature } from './AiCallingMount.jsx';
