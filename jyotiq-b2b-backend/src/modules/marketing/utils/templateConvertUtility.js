/**
 * templateConvertUtility.js
 * Safely encodes template JSON for DB storage by converting non-ASCII chars
 * into numeric HTML entities, while preserving already-encoded entities.
 */

/**
 * Encode a single component's text-ish fields.
 * Kept for backward compatibility, but now uses the broader encoder.
 */
function encodeEmojiInComponent(component) {
    if (!component) return component;

    const encoded = { ...component };

    if (typeof encoded.text === 'string') {
        encoded.text = encodeUnsafeChars(encoded.text);
    }

    if (Array.isArray(encoded.variables)) {
        encoded.variables = encoded.variables.map(v =>
            typeof v === 'string' ? encodeUnsafeChars(v) : _deepEncodeStrings(v)
        );
    }

    if (encoded.example) {
        encoded.example = _deepEncodeStrings(encoded.example);
    }

    if (Array.isArray(encoded.buttons)) {
        encoded.buttons = encoded.buttons.map(btn => _deepEncodeStrings(btn));
    }

    return encoded;
}

/**
 * Backward-compatible function name.
 * Now encodes all non-ASCII characters, not just emoji/currency.
 */
function encodeEmojiInText(text) {
    return encodeUnsafeChars(text);
}

/**
 * Converts all non-ASCII characters to numeric HTML entities.
 * Keeps existing &#123; and &#x1F600; entities untouched.
 *
 * Examples:
 *   🔥 -> &#128293;
 *   ₹  -> &#8377;
 *   ✔️ -> &#10004;&#65039;
 *   व  -> &#2357;
 */
function encodeUnsafeChars(text) {
    if (typeof text !== 'string') return text;

    return text.replace(/&#\d+;|&#x[0-9a-fA-F]+;|[^\x00-\x7F]/gu, (match) => {
        if (/^&#\d+;$/.test(match) || /^&#x[0-9a-fA-F]+;$/.test(match)) {
            return match;
        }

        return Array.from(match)
            .map(ch => `&#${ch.codePointAt(0)};`)
            .join('');
    });
}

/**
 * Decodes numeric HTML entities back to unicode.
 */
function decodeHtmlEntities(text) {
    if (typeof text !== 'string') return text;

    return text
        .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(parseInt(code, 10)))
        .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)));
}

/**
 * Recursively decode all strings inside an object/array.
 */
function decodeTemplateEntities(obj) {
    if (typeof obj === 'string') return decodeHtmlEntities(obj);

    if (Array.isArray(obj)) {
        return obj.map(item => decodeTemplateEntities(item));
    }

    if (obj && typeof obj === 'object') {
        const decoded = {};
        for (const key in obj) {
            decoded[key] = decodeTemplateEntities(obj[key]);
        }
        return decoded;
    }

    return obj;
}

/**
 * Encode every string field in the full template object before DB save.
 */
function encodeTemplateForStorage(template) {
    if (!template) return template;
    return _deepEncodeStrings(template);
}

/**
 * Decode every string field in the full template object after DB read.
 */
function decodeTemplateFromStorage(template) {
    if (!template) return template;
    return decodeTemplateEntities(template);
}

/**
 * Internal deep recursive encoder.
 */
function _deepEncodeStrings(value) {
    if (typeof value === 'string') {
        return encodeUnsafeChars(value);
    }

    if (Array.isArray(value)) {
        return value.map(v => _deepEncodeStrings(v));
    }

    if (value && typeof value === 'object') {
        const result = {};
        for (const key in value) {
            result[key] = _deepEncodeStrings(value[key]);
        }
        return result;
    }

    return value;
}

module.exports = {
    encodeEmojiInComponent,
    encodeEmojiInText,
    encodeUnsafeChars,
    decodeHtmlEntities,
    decodeTemplateEntities,
    encodeTemplateForStorage,
    decodeTemplateFromStorage,
};