import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createFollowupJob,
  getFollowupJob,
  getFollowupJobResults,
} from '../api/voiceAgentEndpoints.js';
import { VoiceAgentApiError } from '../api/voiceAgentClient.js';
import { VOICE_AGENT_ID } from '../access/voiceAgentHardcode.js';
import { mapCampaignLogsToCallContacts } from '../mappers/mapCampaignLogsToCallContacts.js';
import { clipOfferOneLiner } from '../mappers/buildOfferOneLinerFromCampaignMessage.js';
import { isTerminalJobStatus } from '../mappers/jobStatusHelpers.js';

const POLL_MS = 4000;

const LANGUAGE_OPTIONS = [
  { value: 'hinglish', label: 'Hinglish' },
  { value: 'hindi', label: 'Hindi' },
  { value: 'english', label: 'English' },
];

const VOICE_GENDER_OPTIONS = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
];

const TONE_OPTIONS = [
  { value: 'professional', label: 'Professional' },
  { value: 'polite', label: 'Polite' },
  { value: 'friendly', label: 'Friendly' },
  { value: 'formal', label: 'Formal' },
  { value: 'warm', label: 'Warm' },
];

const CALL_MODE_OPTIONS = [
  { value: '', label: 'Default (conversation)' },
  { value: 'conversation', label: 'Conversation' },
  { value: 'announcement', label: 'Announcement' },
];

const ALLOWED_LANGUAGES = new Set(LANGUAGE_OPTIONS.map((o) => o.value));
const ALLOWED_TONES = new Set(TONE_OPTIONS.map((o) => o.value));
const ALLOWED_CALL_MODES = new Set(['announcement', 'conversation']);

function createClientRequestId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `grovit-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function emptyForm(brandName = '', offerOneLiner = '') {
  return {
    offerOneLiner: clipOfferOneLiner(offerOneLiner),
    brandName: brandName || '',
    productBenefit: '',
    productBenefitPreset: '',
    cta: '',
    ctaPreset: '',
    languagePreference: 'hinglish',
    specialDemands: '',
    specialDemandsPreset: '',
    agentName: '',
    validity: '',
    code: '',
    category: '',
    voiceGender: 'female',
    tone: 'professional',
    callMode: '',
    maxCallDuration: 60,
    showAdvanced: false,
    scheduleEnabled: false,
    scheduleDate: '',
    scheduleTime: '',
  };
}

/**
 * Build an ISO 8601 string with local timezone offset from date + time inputs.
 * Returns undefined when disabled, incomplete, invalid, or in the past
 * (a past time is treated as "start now" — same as omitting scheduledAt).
 * @param {{ scheduleEnabled?: boolean, scheduleDate?: string, scheduleTime?: string }} formState
 * @returns {string|undefined}
 */
function buildScheduledAt(formState) {
  if (!formState?.scheduleEnabled) return undefined;
  const date = String(formState?.scheduleDate || '').trim();
  const time = String(formState?.scheduleTime || '').trim();
  if (!date || !time) return undefined;
  // datetime-local style: "YYYY-MM-DDTHH:mm" interpreted as local time.
  const dt = new Date(`${date}T${time}`);
  if (Number.isNaN(dt.getTime())) return undefined;
  // Past or "now" → start immediately (omit scheduledAt).
  if (dt.getTime() <= Date.now()) return undefined;
  const tzOffsetMin = -dt.getTimezoneOffset();
  const sign = tzOffsetMin >= 0 ? '+' : '-';
  const abs = Math.abs(tzOffsetMin);
  const offsetHH = String(Math.floor(abs / 60)).padStart(2, '0');
  const offsetMM = String(abs % 60).padStart(2, '0');
  const yyyy = dt.getFullYear();
  const MM = String(dt.getMonth() + 1).padStart(2, '0');
  const DD = String(dt.getDate()).padStart(2, '0');
  const HH = String(dt.getHours()).padStart(2, '0');
  const Min = String(dt.getMinutes()).padStart(2, '0');
  return `${yyyy}-${MM}-${DD}T${HH}:${Min}:00${sign}${offsetHH}:${offsetMM}`;
}

function trimOrUndefined(value, max) {
  if (value == null) return undefined;
  const s = String(value).trim();
  if (!s) return undefined;
  return max != null ? s.slice(0, max) : s;
}

function isAbortError(err) {
  return err?.name === 'AbortError' || err?.code === 'ABORT_ERR';
}

function mergeJobState(previous, summary) {
  if (!summary || typeof summary !== 'object') return previous;
  const next = { ...summary };
  if (!Array.isArray(next.rejectedContacts) && Array.isArray(previous?.rejectedContacts)) {
    next.rejectedContacts = previous.rejectedContacts;
  }
  // Preserve rejectReason across polls if a later payload omits it.
  if (next.rejectReason == null && previous?.rejectReason != null) {
    next.rejectReason = previous.rejectReason;
  }
  if (next.rejectionReason == null && previous?.rejectionReason != null) {
    next.rejectionReason = previous.rejectionReason;
  }
  return next;
}

/**
 * @param {{
 *   campaignId: string|number,
 *   campaignName?: string,
 *   templateId?: string,
 *   whatsappStatus?: string,
 *   filteredLogs?: unknown[],
 *   defaultBrandName?: string,
 *   defaultOfferOneLiner?: string,
 *   open?: boolean,
 *   existingJobId?: string|null,
 *   onJobCreated?: (job: object) => void,
 * }} params
 */
export function useAiCallingSession({
  campaignId,
  campaignName = '',
  templateId = '',
  whatsappStatus = 'SENT',
  filteredLogs = [],
  defaultBrandName = '',
  defaultOfferOneLiner = '',
  open = false,
  existingJobId = null,
  onJobCreated,
}) {
  const [form, setForm] = useState(() => emptyForm(defaultBrandName, defaultOfferOneLiner));
  const [formError, setFormError] = useState('');
  const [starting, setStarting] = useState(false);
  const [job, setJob] = useState(null);
  const [resultsPayload, setResultsPayload] = useState(null);
  const [pollError, setPollError] = useState('');
  const [jobLoading, setJobLoading] = useState(false);
  const [jobLoadError, setJobLoadError] = useState('');
  const [clientRequestId, setClientRequestId] = useState(null);

  const pollTimerRef = useRef(null);
  const abortRef = useRef(null);
  const startAbortRef = useRef(null);
  const mountedRef = useRef(true);
  const startingRef = useRef(false);
  const clientRequestIdRef = useRef(null);
  const activeJobIdRef = useRef(null);
  const sessionEpochRef = useRef(0);
  const openRef = useRef(open);
  openRef.current = open;

  const contactPreview = mapCampaignLogsToCallContacts(filteredLogs);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current != null) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  const abortInFlightStart = useCallback(() => {
    if (startAbortRef.current) {
      startAbortRef.current.abort();
      startAbortRef.current = null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortInFlightStart();
      stopPolling();
    };
  }, [abortInFlightStart, stopPolling]);

  useEffect(() => {
    if (!open) {
      abortInFlightStart();
      stopPolling();
    }
  }, [open, abortInFlightStart, stopPolling]);

  useEffect(() => {
    if (!open) return;
    const offer = clipOfferOneLiner(defaultOfferOneLiner);
    setForm((prev) => {
      let next = prev;
      if (!prev.brandName && defaultBrandName) {
        next = { ...next, brandName: defaultBrandName };
      }
      if (!String(prev.offerOneLiner || '').trim() && offer) {
        next = { ...next, offerOneLiner: offer };
      }
      return next;
    });
  }, [open, defaultBrandName, defaultOfferOneLiner]);

  const updateForm = useCallback((patch) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setFormError('');
  }, []);

  const pollOnce = useCallback(async (jobId, signal) => {
    const [summaryResult, resultsResult] = await Promise.allSettled([
      getFollowupJob(jobId, { signal, includeResults: true }),
      getFollowupJobResults(jobId, signal),
    ]);

    if (!mountedRef.current || signal?.aborted) return null;

    if (summaryResult.status === 'rejected' && resultsResult.status === 'rejected') {
      const reason = summaryResult.reason;
      if (isAbortError(reason) || signal?.aborted) return null;
      throw reason;
    }

    if (summaryResult.status === 'fulfilled') {
      const summary = summaryResult.value;
      setJob((prev) => mergeJobState(prev, summary));
      if (Array.isArray(summary?.results)) {
        setResultsPayload({
          jobId: summary?.jobId || jobId,
          status: summary?.status,
          counts: summary?.counts,
          results: summary.results,
        });
        if (resultsResult.status !== 'fulfilled') setPollError('');
      }
    } else if (!isAbortError(summaryResult.reason)) {
      setPollError(summaryResult.reason?.message || 'Failed to refresh job summary');
    }

    if (resultsResult.status === 'fulfilled') {
      setResultsPayload(resultsResult.value);
      setPollError('');
    } else if (
      !isAbortError(resultsResult.reason)
      && summaryResult.status === 'fulfilled'
      && !Array.isArray(summaryResult.value?.results)
    ) {
      setPollError(resultsResult.reason?.message || 'Failed to refresh call results');
    }

    if (summaryResult.status === 'fulfilled') return summaryResult.value;
    if (resultsResult.status === 'fulfilled') return resultsResult.value;
    return null;
  }, []);

  const schedulePoll = useCallback((jobId) => {
    stopPolling();
    activeJobIdRef.current = String(jobId);
    const controller = new AbortController();
    abortRef.current = controller;

    const tick = async () => {
      try {
        const snapshot = await pollOnce(jobId, controller.signal);
        if (!mountedRef.current || controller.signal.aborted) return;
        if (activeJobIdRef.current !== String(jobId)) return;

        if (isTerminalJobStatus(snapshot?.status)) {
          abortRef.current = null;
          return;
        }
        pollTimerRef.current = setTimeout(tick, POLL_MS);
      } catch (err) {
        if (controller.signal.aborted || isAbortError(err) || !mountedRef.current) return;
        if (activeJobIdRef.current !== String(jobId)) return;
        setPollError(err?.message || 'Failed to refresh call results');
        pollTimerRef.current = setTimeout(tick, POLL_MS);
      }
    };

    tick();
  }, [pollOnce, stopPolling]);

  useEffect(() => {
    if (!open || !existingJobId) return undefined;

    const controller = new AbortController();
    setJobLoading(true);
    setJobLoadError('');
    setFormError('');
    setPollError('');

    (async () => {
      try {
        const loaded = await getFollowupJob(existingJobId, {
          signal: controller.signal,
          includeResults: true,
        });
        if (!mountedRef.current || controller.signal.aborted) return;

        setJob(loaded);
        if (Array.isArray(loaded?.results)) {
          setResultsPayload({
            jobId: loaded?.jobId || existingJobId,
            status: loaded?.status,
            counts: loaded?.counts,
            results: loaded.results,
          });
        } else {
          setResultsPayload({
            jobId: loaded?.jobId || existingJobId,
            status: loaded?.status,
            counts: loaded?.counts,
            results: [],
          });
          try {
            const results = await getFollowupJobResults(existingJobId, controller.signal);
            if (!mountedRef.current || controller.signal.aborted) return;
            if (results) setResultsPayload(results);
          } catch (err) {
            if (!isAbortError(err) && !controller.signal.aborted && mountedRef.current) {
              setPollError(err?.message || 'Failed to load call results');
            }
          }
        }

        if (!isTerminalJobStatus(loaded?.status)) {
          schedulePoll(String(loaded?.jobId || existingJobId));
        }
      } catch (err) {
        if (controller.signal.aborted || isAbortError(err) || !mountedRef.current) return;
        setJobLoadError(err?.message || 'Failed to load call job');
      } finally {
        if (!controller.signal.aborted && mountedRef.current) {
          setJobLoading(false);
        }
      }
    })();

    return () => controller.abort();
  }, [open, existingJobId, schedulePoll]);

  const startCalling = useCallback(async () => {
    if (startingRef.current) return;

    setFormError('');
    setPollError('');

    const offer = String(form.offerOneLiner || '').trim();
    if (offer.length < 3 || offer.length > 120) {
      setFormError('Custom message must be 3–120 characters.');
      return;
    }
    if (campaignId == null || campaignId === '') {
      setFormError('Missing campaign id.');
      return;
    }

    const { contacts, totalAvailable } = mapCampaignLogsToCallContacts(filteredLogs);
    if (!contacts.length) {
      setFormError(
        totalAvailable === 0
          ? 'No contacts with phone numbers in the current list.'
          : 'No dialable contacts in the current list.',
      );
      return;
    }

    const requestId = clientRequestIdRef.current || createClientRequestId();
    clientRequestIdRef.current = requestId;
    setClientRequestId(requestId);

    /** @type {Record<string, unknown>} */
    const campaignPayload = {
      offerOneLiner: offer,
    };
    const brandName = trimOrUndefined(form.brandName, 80);
    const productBenefit = trimOrUndefined(form.productBenefit, 160);
    const cta = trimOrUndefined(form.cta, 120);
    const languagePreference = trimOrUndefined(form.languagePreference);
    const agentName = trimOrUndefined(form.agentName, 40);
    const validity = trimOrUndefined(form.validity, 80);
    const code = trimOrUndefined(form.code, 40);
    const category = trimOrUndefined(form.category, 60);

    if (brandName) campaignPayload.brandName = brandName;
    if (productBenefit) campaignPayload.productBenefit = productBenefit;
    if (cta) campaignPayload.cta = cta;
    if (languagePreference && ALLOWED_LANGUAGES.has(languagePreference)) {
      campaignPayload.languagePreference = languagePreference;
    }
    if (agentName) campaignPayload.agentName = agentName;
    if (validity) campaignPayload.validity = validity;
    if (code) campaignPayload.code = code;
    if (category) campaignPayload.category = category;

    /** @type {Record<string, unknown>} */
    const body = {
      clientRequestId: requestId,
      campaignId,
      whatsappStatus: String(whatsappStatus || 'SENT').toUpperCase(),
      agentId: VOICE_AGENT_ID,
      contacts,
      campaign: campaignPayload,
      enforcePolicy: false,
    };

    const name = trimOrUndefined(campaignName);
    const tpl = trimOrUndefined(templateId);
    const specialDemands = trimOrUndefined(form.specialDemands, 500);
    const voiceGender = trimOrUndefined(form.voiceGender);
    const tone = trimOrUndefined(form.tone);
    const callMode = trimOrUndefined(form.callMode);
    const maxCallDuration = form.maxCallDuration || 60;

    if (name) body.campaignName = name;
    if (tpl) body.templateId = tpl;
    if (specialDemands) body.specialDemands = specialDemands;
    if (voiceGender) body.voiceGender = voiceGender;
    if (tone) body.tone = tone;
    if (callMode && ALLOWED_CALL_MODES.has(callMode)) body.callMode = callMode;
    if (maxCallDuration && maxCallDuration !== 60) body.maxCallDuration = maxCallDuration;

    // Optional scheduling — only sent when enabled and a valid future time is set.
    const scheduledAt = buildScheduledAt(form);
    if (scheduledAt) body.scheduledAt = scheduledAt;

    startingRef.current = true;
    setStarting(true);
    const epoch = sessionEpochRef.current;
    const startController = new AbortController();
    startAbortRef.current = startController;
    try {
      const created = await createFollowupJob(body, startController.signal);
      if (
        !mountedRef.current
        || !openRef.current
        || epoch !== sessionEpochRef.current
        || startController.signal.aborted
      ) {
        return;
      }
      setJob(created);
      setResultsPayload({
        jobId: created?.jobId,
        status: created?.status,
        counts: created?.counts,
        results: [],
      });
      if (created?.jobId) {
        schedulePoll(String(created.jobId));
      }
      try {
        onJobCreated?.(created);
      } catch {
        /* ignore listener errors */
      }
    } catch (err) {
      if (
        !mountedRef.current
        || isAbortError(err)
        || startController.signal.aborted
        || epoch !== sessionEpochRef.current
      ) {
        return;
      }
      const message = err instanceof VoiceAgentApiError
        ? err.message
        : (err?.message || 'Failed to start AI calling job');
      setFormError(message);
    } finally {
      if (startAbortRef.current === startController) {
        startAbortRef.current = null;
      }
      startingRef.current = false;
      if (mountedRef.current && epoch === sessionEpochRef.current) {
        setStarting(false);
      }
    }
  }, [
    form,
    campaignId,
    campaignName,
    templateId,
    whatsappStatus,
    filteredLogs,
    schedulePoll,
    onJobCreated,
  ]);

  const resetSession = useCallback(() => {
    sessionEpochRef.current += 1;
    const preserveRequestId = startingRef.current ? clientRequestIdRef.current : null;
    abortInFlightStart();
    stopPolling();
    activeJobIdRef.current = null;
    clientRequestIdRef.current = preserveRequestId;
    startingRef.current = false;
    setJob(null);
    setResultsPayload(null);
    setPollError('');
    setFormError('');
    setJobLoadError('');
    setJobLoading(false);
    setClientRequestId(preserveRequestId);
    setStarting(false);
    setForm(emptyForm(defaultBrandName, defaultOfferOneLiner));
  }, [abortInFlightStart, defaultBrandName, defaultOfferOneLiner, stopPolling]);

  const clippedDefaultOffer = clipOfferOneLiner(defaultOfferOneLiner);
  const offerAutofilled = Boolean(
    clippedDefaultOffer
    && clipOfferOneLiner(form.offerOneLiner) === clippedDefaultOffer,
  );

  return {
    form,
    updateForm,
    formError,
    starting,
    job,
    resultsPayload,
    pollError,
    jobLoading,
    jobLoadError,
    contactPreview,
    clientRequestId,
    offerAutofilled,
    clippedDefaultOffer,
    startCalling,
    resetSession,
    stopPolling,
    languageOptions: LANGUAGE_OPTIONS,
    voiceGenderOptions: VOICE_GENDER_OPTIONS,
    toneOptions: TONE_OPTIONS,
    callModeOptions: CALL_MODE_OPTIONS,
  };
}
