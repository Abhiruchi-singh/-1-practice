import { getAuthItem } from '../utils/authSessionStorage.js';
import { getPrmotoApiRoot } from '../config/apiEndpoints.js';

const BASE_URL = `${getPrmotoApiRoot()}`;
const WHATSAPP_INSTANT_MESSAGE_SECRET = 'n';

const getMarketingConfig = () => {
    try {
        const userStr = getAuthItem("user");
        if (userStr) {
            const user = JSON.parse(userStr);
            return {
                token: user.prmoto_access_token || null,
                userid: user.prmoto_id || null
            };
        }
    } catch (e) {
        console.error("❌ Chat Service: Failed to parse user from session storage", e);
    }
    return { token: null, userid: null };
};

const getHeaders = () => {
    const { token } = getMarketingConfig();
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
};

export const fetchContacts = async (pageIndex = 1, recordPerPage = 20) => {
    const { userid } = getMarketingConfig();
    const response = await fetch(`${BASE_URL}/Campaign/v1.0/getContacts`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ userid, pageIndex, recordPerPage })
    });
    return response.json();
};

// Task #67: chat transfer — record history + reassign; read history.
export const transferChat = async ({ contact, contactName, fromUser, toUser, note }) => {
    const { userid } = getMarketingConfig();
    const response = await fetch(`${getPrmotoApiRoot()}/whatsapp/${encodeURIComponent(userid)}/transfer-chat`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ contact_ref: contact, contact_name: contactName, from_user: fromUser, to_user: toUser, note })
    });
    return response.json();
};

export const getTransferHistory = async (contact, limit = 50) => {
    const { userid } = getMarketingConfig();
    const response = await fetch(`${getPrmotoApiRoot()}/whatsapp/${encodeURIComponent(userid)}/transfer-history?contact=${encodeURIComponent(contact)}&limit=${limit}`, {
        method: 'GET',
        headers: getHeaders(),
    });
    return response.json();
};

// Task #64: keyword search inside a conversation via /whatsapp/{tenantId}/search-conversation
export const searchConversation = async (contact, query, limit = 50) => {
    const { userid } = getMarketingConfig();
    const response = await fetch(`${getPrmotoApiRoot()}/whatsapp/${encodeURIComponent(userid)}/search-conversation`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ contact, query, limit })
    });
    return response.json();
};

export const fetchMessages = async (contact, pageIndex = 1, recordPerPage = 20) => {
    const { userid } = getMarketingConfig();
    const payload = { 
        userid, 
        contact, 
        pageIndex: String(pageIndex), 
        recordPerPage: String(recordPerPage) 
    };
    console.log('🚀 Request: POST /v1.0/getWhatsappConversation', payload);
    const response = await fetch(`${BASE_URL}/Whatsapp/v1.0/getWhatsappConversation`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
    return response.json();
};

export const sendTextMessage = async (contact, message) => {
    const { userid } = getMarketingConfig();
    const response = await fetch(`${BASE_URL}/Whatsapp/sendInstantMessage`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ userid, message, contact, secret: WHATSAPP_INSTANT_MESSAGE_SECRET })
    });
    return response.json();
};

export const sendMediaMessage = async (mobile, mediaData) => {
    const { userid } = getMarketingConfig();
    const response = await fetch(`${BASE_URL}/Whatsapp/sendMedia`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ userid, mobile, mediaData })
    });
    return response.json();
};

export const getUploadedMedia = async (offset = 0, page = 1) => {
    const { userid } = getMarketingConfig();
    const response = await fetch(`${BASE_URL}/Whatsapp/getUploadedMedia`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ userid, offset, page })
    });
    return response.json();
};

export default {
    fetchContacts,
    searchConversation,
    transferChat,
    getTransferHistory,
    fetchMessages,
    sendTextMessage,
    sendMediaMessage,
    getUploadedMedia
};
