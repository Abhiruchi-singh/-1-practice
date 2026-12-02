import { getAstroraagApiBaseUrl } from '../../../config/apiEndpoints.js';

// ── API ───────────────────────────────────────────────────────────────────────
const fetchAstrologerUsers = async (astrologerId = 167) => {
    const res = await fetch(`${getAstroraagApiBaseUrl()}/astrologer/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ astrologer_id: astrologerId }),
    });
    if (!res.ok) throw new Error('Failed to fetch users');
    return res.json();
};

export default fetchAstrologerUsers;
