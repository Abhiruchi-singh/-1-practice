/**
 * Meta Marketing API client (Graph)
 * Normalized { ok, data, error, status } responses for CTWA / Ads calls.
 */

const axios = require('axios');
const commonFunction = require('./commonFunction');

const LOG_LOCATION = './logs/';
const LOG_NAME = 'MetaMarketingClient';
const API_VERSION = process.env.WHATSAPP_API_VERSION || process.env.META_ADS_API_VERSION || 'v21.0';
const GRAPH_BASE = `https://graph.facebook.com/${API_VERSION}`;

function actPath(adAccountId) {
    const id = String(adAccountId || '').replace(/^act_/, '');
    return `act_${id}`;
}

function parseError(err) {
    const data = err?.response?.data;
    const metaErr = data?.error;
    return {
        message: metaErr?.error_user_msg || metaErr?.message || err.message || 'Meta API error',
        code: metaErr?.code || err?.response?.status || null,
        type: metaErr?.type || null,
        fbtrace_id: metaErr?.fbtrace_id || null,
        raw: data || null
    };
}

async function request({ method = 'GET', path, token, params, body, formData = null }) {
    const url = path.startsWith('http') ? path : `${GRAPH_BASE}/${path.replace(/^\//, '')}`;

    try {
        commonFunction.writeLog(
            LOG_LOCATION,
            LOG_NAME,
            `${method} ${url} body=${formData ? '[multipart]' : JSON.stringify(body || {})}`
        );

        const headers = {
            Authorization: `Bearer ${token}`
        };

        let response;
        if (formData) {
            response = await axios({
                method,
                url,
                headers: { ...headers, ...formData.getHeaders() },
                data: formData,
                params,
                maxBodyLength: Infinity,
                maxContentLength: Infinity,
                validateStatus: () => true
            });
        } else {
            headers['Content-Type'] = 'application/json';
            response = await axios({
                method,
                url,
                headers,
                params,
                data: body,
                validateStatus: () => true
            });
        }

        const data = response.data;
        if (response.status >= 200 && response.status < 300 && !data?.error) {
            commonFunction.writeLog(LOG_LOCATION, LOG_NAME, `OK ${method} ${url} → ${JSON.stringify(data).slice(0, 2000)}`);
            return { ok: true, data, status: response.status, error: null };
        }

        const error = {
            message: data?.error?.error_user_msg || data?.error?.message || `HTTP ${response.status}`,
            code: data?.error?.code || response.status,
            type: data?.error?.type || null,
            fbtrace_id: data?.error?.fbtrace_id || null,
            raw: data
        };
        commonFunction.writeLog(LOG_LOCATION, LOG_NAME, `FAIL ${method} ${url} → ${JSON.stringify(error)}`);
        return { ok: false, data: null, status: response.status, error };
    } catch (err) {
        const error = parseError(err);
        commonFunction.writeLog(LOG_LOCATION, LOG_NAME, `EXCEPTION ${method} ${url} → ${error.message}`);
        return { ok: false, data: null, status: err?.response?.status || 500, error };
    }
}

module.exports = {
    API_VERSION,
    GRAPH_BASE,
    actPath,
    get: (path, token, params) => request({ method: 'GET', path, token, params }),
    post: (path, token, body) => request({ method: 'POST', path, token, body }),
    postForm: (path, token, formData) => request({ method: 'POST', path, token, formData }),
    del: (path, token) => request({ method: 'DELETE', path, token }),
    request
};
