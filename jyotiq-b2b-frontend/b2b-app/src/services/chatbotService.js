import { getAuthItem, getStoredUser } from '../utils/authSessionStorage.js';

import { getChatbotBaseUrl } from '../config/apiEndpoints.js';

const CHATBOT_BASE_URL = getChatbotBaseUrl();

const getChatbotBearerHeaders = () => {
  try {
    const user = getStoredUser();
    const token = user?.prmoto_access_token || null;
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  } catch {
    return { 'Content-Type': 'application/json' };
  }
};

export const getHeaders = () => ({
  'Content-Type': 'application/json',
  'Authorization': 'Basic dXNlcjpwYXNz'
});

export const getUserId = () => {
  const u = getStoredUser();
  return u?.prmoto_id || 'A1001';
};

// ─── Emoji Mapping ───────────────────────────────────────────────────────────
const EMOJI_MAP = {
  '🙏': '[E:8J+Zjw==]',
  '👇': '[E:8J+Rhw==]',
  '🔮': '[E:8J+Urg==]',
  '🏠': '[E:8J+PoA==]',
  '📅': '[E:8J+ThQ==]',
  '✅': '[E:4pyF]',
  '😔': '[E:8J+YlA==]',
  '⭐': '[E:4pmu]',
  '💰': '[E:8J+SsA==]',
  '📞': '[E:8J+Tng==]',
  '🎉': '[E:8J+OiQ==]'
};

export const encodeEmojis = (str) => {
  if (typeof str !== 'string') return str;
  let res = str;
  for (const [emoji, code] of Object.entries(EMOJI_MAP)) {
    res = res.replaceAll(emoji, code);
  }
  return res;
};

export const decodeEmojis = (str) => {
  if (typeof str !== 'string') return str;
  let res = str;
  for (const [emoji, code] of Object.entries(EMOJI_MAP)) {
    res = res.replaceAll(code, emoji);
  }
  return res;
};

export const deepMapStrings = (obj, fn) => {
  if (typeof obj === 'string') return fn(obj);
  if (Array.isArray(obj)) return obj.map(item => deepMapStrings(item, fn));
  if (obj !== null && typeof obj === 'object') {
    const res = {};
    for (const key in obj) {
      res[key] = deepMapStrings(obj[key], fn);
    }
    return res;
  }
  return obj;
};

// Helper for standard POST calls
const postRequest = async (endpoint, body) => {
  try {
    const encodedBody = deepMapStrings(body, encodeEmojis);
    console.log(`🚀 Request: POST ${CHATBOT_BASE_URL}${endpoint}`, encodedBody);
    const response = await fetch(`${CHATBOT_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(encodedBody)
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    console.log(`📥 Response: ${endpoint}`, data);
    return deepMapStrings(data, decodeEmojis);
  } catch (error) {
    console.error(`❌ Chatbot Service: Error in ${endpoint}:`, error);
    throw error;
  }
};

// ─── Flows ───────────────────────────────────────────────────────────────────

export const getFlows = async () => {
  return postRequest('/getFlows', { userid: getUserId() });
};

export const createFlow = async ({ phone_number_id, flow_name, welcome_message, fallback_message }) => {
  return postRequest('/createFlow', {
    userid: getUserId(),
    phone_number_id,
    flow_name,
    welcome_message,
    fallback_message
  });
};

export const updateFlow = async ({ flow_id, flow_name, welcome_message, fallback_message, is_active }) => {
  return postRequest('/updateFlow', {
    userid: getUserId(),
    flow_id,
    flow_name,
    welcome_message,
    fallback_message,
    is_active
  });
};

export const deleteFlow = async (flow_id) => {
  return postRequest('/deleteFlow', {
    userid: getUserId(),
    flow_id
  });
};

export const getFullFlow = async (flow_id) => {
  return postRequest('/getFullFlow', {
    userid: getUserId(),
    flow_id
  });
};

// ─── Nodes ───────────────────────────────────────────────────────────────────

export const createNode = async ({
  flow_id,
  node_key,
  label,
  trigger_keywords = [],
  trigger_button_ids = [],
  parent_node_id = null,
  is_root = false,
  is_fallback = false,
  sort_order = 1
}) => {
  return postRequest('/createNode', {
    userid: getUserId(),
    flow_id,
    node_key,
    label,
    trigger_keywords,
    trigger_button_ids,
    parent_node_id,
    is_root: is_root ? 1 : 0,
    is_fallback: is_fallback ? 1 : 0,
    sort_order
  });
};

export const updateNode = async ({
  node_id,
  node_key,
  label,
  trigger_keywords = [],
  trigger_button_ids = [],
  parent_node_id = null,
  is_root = false,
  is_fallback = false,
  sort_order = 1,
  is_active = 1
}) => {
  return postRequest('/updateNode', {
    userid: getUserId(),
    node_id,
    node_key,
    label,
    trigger_keywords,
    trigger_button_ids,
    parent_node_id,
    is_root: is_root ? 1 : 0,
    is_fallback: is_fallback ? 1 : 0,
    sort_order,
    is_active
  });
};

export const deleteNode = async (node_id) => {
  return postRequest('/deleteNode', {
    userid: getUserId(),
    node_id
  });
};

// ─── Responses ───────────────────────────────────────────────────────────────

export const createNodeResponse = async ({
  node_id,
  sort_order = 1,
  response_type,
  response_config
}) => {
  return postRequest('/createNodeResponse', {
    userid: getUserId(),
    node_id,
    sort_order,
    response_type,
    response_config
  });
};

export const updateNodeResponse = async ({
  response_id,
  sort_order = 1,
  response_type,
  response_config,
  is_active = 1
}) => {
  return postRequest('/updateNodeResponse', {
    userid: getUserId(),
    response_id,
    sort_order,
    response_type,
    response_config,
    is_active
  });
};

export const deleteNodeResponse = async (response_id) => {
  return postRequest('/deleteNodeResponse', {
    userid: getUserId(),
    response_id
  });
};

// ─── Sessions & Logs ──────────────────────────────────────────────────────────

export const getSessions = async ({ flow_id, start_date, end_date }) => {
  return postRequest('/getSessions', {
    userid: getUserId(),
    flow_id,
    start_date,
    end_date
  });
};

export const getSessionMessages = async (session_id) => {
  return postRequest('/getSessionMessages', {
    userid: getUserId(),
    session_id
  });
};

// ─── Analytics ───────────────────────────────────────────────────────────────

export const getFlowAnalytics = async (flow_id) => {
  return postRequest('/getFlowAnalytics', {
    userid: getUserId(),
    flow_id
  });
};

// ─── WhatsApp session window (24h messaging window) ───────────────────────────

export const getSessionWindow = async ({
  phone_number_id,
  client_id,
  contact_number,
  country_code,
}) => {
  const payload = {
    phone_number_id: String(phone_number_id || ''),
    client_id: String(client_id || ''),
    contact_number: String(contact_number || ''),
    country_code: String(country_code || ''),
  };

  const response = await fetch(`${CHATBOT_BASE_URL}/v1.0/session-window`, {
    method: 'POST',
    headers: getChatbotBearerHeaders(),
    body: JSON.stringify(payload),
  });

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    const message = data?.responseMessage || data?.message || `HTTP ${response.status}`;
    throw new Error(message);
  }

  return data;
};

const isSessionFlagOn = (value) => value === true || value === 1 || value === '1';
const isSessionFlagOff = (value) => value === false || value === 0 || value === '0';

/**
 * Map session-window API payload to UI state.
 * Example inactive response:
 * { status: true, found: false, data: { is_window_open: 0, must_send_template: 1, ... } }
 */
export const parseSessionWindowState = (res) => {
  if (!res || typeof res !== 'object') {
    return { active: null, mustSendTemplate: false, message: '' };
  }

  const data = res.data ?? res.response?.data ?? {};
  const message = String(res.message || data.message || '').trim();

  if (isSessionFlagOn(data.must_send_template)) {
    return { active: false, mustSendTemplate: true, message };
  }

  if (isSessionFlagOn(data.is_expired) && isSessionFlagOff(data.is_window_open)) {
    return { active: false, mustSendTemplate: true, message };
  }

  if (isSessionFlagOff(data.is_window_open)) {
    return {
      active: false,
      mustSendTemplate: isSessionFlagOn(data.must_send_template),
      message,
    };
  }

  if (isSessionFlagOn(data.is_window_open)) {
    return { active: true, mustSendTemplate: false, message };
  }

  if (isSessionFlagOff(data.can_send_interactive)) {
    return {
      active: false,
      mustSendTemplate: isSessionFlagOn(data.must_send_template),
      message,
    };
  }

  if (res.found === false) {
    return { active: false, mustSendTemplate: true, message };
  }

  if (res.found === true) {
    return { active: true, mustSendTemplate: false, message };
  }

  return { active: null, mustSendTemplate: false, message };
};

/** Returns true (active), false (inactive), or null (unknown). */
export const parseSessionWindowActive = (res) => parseSessionWindowState(res).active;
