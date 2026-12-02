/**
 * emojiCodec.js
 * Encodes emojis → [E:base64] before DB write
 * Decodes [E:base64] → emojis after DB read
 * Keeps all non-emoji text fully readable in DB
 */

const EMOJI_REGEX = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|[\u{1F000}-\u{1F02F}]|[\u{1F0A0}-\u{1F0FF}]|[\u{1F100}-\u{1F1FF}]|[\u{1F200}-\u{1F2FF}]|[\u{1F004}]|[\u{1F0CF}]|[\u{1F170}-\u{1F171}]|[\u{1F17E}-\u{1F17F}]|[\u{1F18E}]|[\u{231A}-\u{231B}]|[\u{23E9}-\u{23F3}]|[\u{23F8}-\u{23FA}]|[\u{25AA}-\u{25AB}]|[\u{25B6}]|[\u{25C0}]|[\u{25FB}-\u{25FE}]|[\u{2614}-\u{2615}]|[\u{2648}-\u{2653}]|[\u{267F}]|[\u{2693}]|[\u{26A1}]|[\u{26AA}-\u{26AB}]|[\u{26BD}-\u{26BE}]|[\u{26C4}-\u{26C5}]|[\u{26CE}]|[\u{26D4}]|[\u{26EA}]|[\u{26F2}-\u{26F3}]|[\u{26F5}]|[\u{26FA}]|[\u{26FD}]|[\u{2702}]|[\u{2705}]|[\u{2708}-\u{270D}]|[\u{270F}]|[\u{2712}]|[\u{2714}]|[\u{2716}]|[\u{271D}]|[\u{2721}]|[\u{2728}]|[\u{2733}-\u{2734}]|[\u{2744}]|[\u{2747}]|[\u{274C}]|[\u{274E}]|[\u{2753}-\u{2755}]|[\u{2757}]|[\u{2763}-\u{2764}]|[\u{2795}-\u{2797}]|[\u{27A1}]|[\u{27B0}]|[\u{27BF}]|[\u{2934}-\u{2935}]|[\u{2B05}-\u{2B07}]|[\u{2B1B}-\u{2B1C}]|[\u{2B50}]|[\u{2B55}]|[\u{3030}]|[\u{303D}]|[\u{3297}]|[\u{3299}]/gu;

const PLACEHOLDER_REGEX = /\[E:([A-Za-z0-9+/=]+)\]/g;

// ─────────────────────────────────────────────
// ENCODE: emoji → [E:base64]  (before saving to DB)
// ─────────────────────────────────────────────
function encodeEmojis(text) {
    if (!text) return text;
    return text.replace(EMOJI_REGEX, (emoji) => {
        const b64 = Buffer.from(emoji, 'utf8').toString('base64');
        return `[E:${b64}]`;
    });
}

// ─────────────────────────────────────────────
// DECODE: [E:base64] → emoji  (after reading from DB)
// ─────────────────────────────────────────────
function decodeEmojis(text) {
    if (!text) return text;
    return text.replace(PLACEHOLDER_REGEX, (_, b64) => {
        return Buffer.from(b64, 'base64').toString('utf8');
    });
}

// ─────────────────────────────────────────────
// ENCODE OBJECT: recursively encode all string values
// (for JSON config objects before DB write)
// ─────────────────────────────────────────────
function encodeObject(obj) {
    if (!obj) return obj;
    if (typeof obj === 'string') return encodeEmojis(obj);
    if (Array.isArray(obj)) return obj.map(encodeObject);
    if (typeof obj === 'object') {
        const result = {};
        for (const [key, val] of Object.entries(obj)) {
            result[key] = encodeObject(val);
        }
        return result;
    }
    return obj;
}

// ─────────────────────────────────────────────
// DECODE OBJECT: recursively decode all string values
// (for JSON config objects after DB read)
// ─────────────────────────────────────────────
function decodeObject(obj) {
    if (!obj) return obj;
    if (typeof obj === 'string') return decodeEmojis(obj);
    if (Array.isArray(obj)) return obj.map(decodeObject);
    if (typeof obj === 'object') {
        const result = {};
        for (const [key, val] of Object.entries(obj)) {
            result[key] = decodeObject(val);
        }
        return result;
    }
    return obj;
}

// ─────────────────────────────────────────────
// ENCODE JSON STRING: stringify → encode → return string for DB
// ─────────────────────────────────────────────
function encodeJsonForDb(obj) {
    const encoded = encodeObject(obj);
    return JSON.stringify(encoded);
}

// ─────────────────────────────────────────────
// DECODE JSON STRING: parse → decode → return object
// ─────────────────────────────────────────────
function decodeJsonFromDb(jsonString) {
    if (!jsonString) return null;
    try {
        const parsed = typeof jsonString === 'string' ? JSON.parse(jsonString) : jsonString;
        return decodeObject(parsed);
    } catch (_) {
        return jsonString;
    }
}

module.exports = {
    encodeEmojis,
    decodeEmojis,
    encodeObject,
    decodeObject,
    encodeJsonForDb,
    decodeJsonFromDb
};
