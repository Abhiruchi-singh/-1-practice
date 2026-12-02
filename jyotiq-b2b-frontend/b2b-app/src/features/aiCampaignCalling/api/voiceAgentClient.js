/**
 * Thin Voice Agent HTTP client — isolated from GrovIT marketing/B2B services.
 * Env (Vite):
 *   VITE_VOICE_AGENT_BASE_URL=http://localhost:3001
 *   VITE_VOICE_AGENT_API_KEY=<GROVIT_INTEGRATION_API_KEY>
 */

export class VoiceAgentApiError extends Error {
  /**
   * @param {string} message
   * @param {{ code?: string, status?: number, details?: unknown }} [meta]
   */
  constructor(message, meta = {}) {
    super(message);
    this.name = 'VoiceAgentApiError';
    this.code = meta.code || 'UNKNOWN';
    this.status = meta.status;
    this.details = meta.details;
  }
}

function readBaseUrl() {
  const raw = import.meta.env.VITE_VOICE_AGENT_BASE_URL;
  return typeof raw === 'string' ? raw.trim().replace(/\/+$/, '') : '';
}

function readApiKey() {
  const raw = import.meta.env.VITE_VOICE_AGENT_API_KEY;
  return typeof raw === 'string' ? raw.trim() : '';
}

export function getVoiceAgentConfig() {
  return {
    baseUrl: readBaseUrl(),
    apiKey: readApiKey(),
  };
}

export function assertVoiceAgentConfigured() {
  const { baseUrl, apiKey } = getVoiceAgentConfig();
  if (!baseUrl || !apiKey) {
    throw new VoiceAgentApiError(
      'Voice Agent is not configured. Set VITE_VOICE_AGENT_BASE_URL and VITE_VOICE_AGENT_API_KEY.',
      { code: 'NOT_CONFIGURED' },
    );
  }
  return { baseUrl, apiKey };
}

function isAbortError(err) {
  return (
    err?.name === 'AbortError'
    || err?.code === 'ABORT_ERR'
    || (typeof DOMException !== 'undefined' && err instanceof DOMException && err.name === 'AbortError')
  );
}

/**
 * @param {string} path - Absolute path starting with /
 * @param {{ method?: string, body?: unknown, signal?: AbortSignal }} [options]
 */
export async function voiceAgentRequest(path, options = {}) {
  const { baseUrl, apiKey } = assertVoiceAgentConfigured();
  const method = (options.method || 'GET').toUpperCase();
  const headers = {
    Accept: 'application/json',
    'X-Api-Key': apiKey,
  };

  /** @type {RequestInit} */
  const init = {
    method,
    headers,
    signal: options.signal,
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(options.body);
  }

  const url = `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  let response;
  try {
    response = await fetch(url, init);
  } catch (err) {
    // Preserve AbortError so callers can ignore cancelled requests cleanly.
    if (isAbortError(err) || options.signal?.aborted) {
      const abortErr = err instanceof Error ? err : new Error('Aborted');
      abortErr.name = 'AbortError';
      throw abortErr;
    }
    throw new VoiceAgentApiError(
      err?.message || 'Network error contacting Voice Agent',
      { code: 'NETWORK_ERROR', details: err },
    );
  }

  let payload = null;
  const text = await response.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      throw new VoiceAgentApiError('Voice Agent returned non-JSON response', {
        code: 'INVALID_RESPONSE',
        status: response.status,
        details: text.slice(0, 300),
      });
    }
  }

  if (payload && payload.success === false) {
    const err = payload.error || {};
    throw new VoiceAgentApiError(err.message || 'Voice Agent request failed', {
      code: err.code || 'API_ERROR',
      status: response.status,
      details: err,
    });
  }

  if (!response.ok) {
    throw new VoiceAgentApiError(
      payload?.error?.message || `Voice Agent HTTP ${response.status}`,
      {
        code: payload?.error?.code || 'HTTP_ERROR',
        status: response.status,
        details: payload,
      },
    );
  }

  if (payload && payload.success === true) {
    return payload.data;
  }

  // Tolerate unwrapped data if server ever returns raw payload after 2xx
  return payload;
}
