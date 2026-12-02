/**
 * UnicodeUtility - Extended NodeJS utility
 * Handles detection, replacement (base64 placeholders), and restoration
 * of emojis, currency symbols, and any character outside the Latin charset.
 */

// ─────────────────────────────────────────────────────────────
// REGEX PATTERNS
// ─────────────────────────────────────────────────────────────

const SURROGATE_PAIR_REGEX = /[\uD800-\uDBFF][\uDC00-\uDFFF]/gu;
const EMOJI_REGEX = /[\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF]|[\u{1F300}-\u{1F6FF}]|[\u{1F900}-\u{1F9FF}]|[\u{1F1E6}-\u{1F1FF}]/gu;
const CURRENCY_REGEX = /[\u0024\u00A2-\u00A5\u058F\u060B\u07FE-\u07FF\u09F2-\u09F3\u09FB\u0AF1\u0BF9\u0E3F\u17DB\u20A0-\u20CF\uA838-\uA839\uFDFC\uFE69\uFF04\uFFE0-\uFFE6]/gu;
const NON_LATIN_REGEX = /[\uD800-\uDBFF][\uDC00-\uDFFF]|[^\u0000-\u024F]/gu;
const UNICODE_SPECIAL_REGEX = /[\uD800-\uDBFF][\uDC00-\uDFFF]|[^\u0000-\u024F\u0020-\u007E]/gu;

// Placeholder pattern for restore operations
const PLACEHOLDER_REGEX = /\[Unicode:[a-z]+:[A-Za-z0-9+/=]+\]/g;

// ─────────────────────────────────────────────────────────────
// HTML TAG / ATTRIBUTE PROTECTION HELPERS
// ─────────────────────────────────────────────────────────────

/**
 * Splits an HTML string into alternating segments:
 *   [tag/comment/entity, textNode, tag, textNode, ...]
 * Only text nodes (odd indices) should be processed.
 * Tags, attributes, comments, CDATA, and HTML entities are preserved verbatim.
 *
 * Strategy:
 *   1. Match HTML tags, comments, CDATA, scripts, and style blocks.
 *   2. Everything between them is a text node.
 *
 * @param {string} html
 * @returns {Array<{type: 'tag'|'text', value: string}>}
 */
function segmentHtml(html) {
    // Matches: opening/closing/void tags, comments, CDATA, doctype
    const TAG_REGEX = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<!DOCTYPE[^>]*>|<[^>]+>/gi;

    const segments = [];
    let lastIndex = 0;

    let match;
    TAG_REGEX.lastIndex = 0;
    while ((match = TAG_REGEX.exec(html)) !== null) {
        // Text before this tag
        if (match.index > lastIndex) {
            segments.push({ type: 'text', value: html.slice(lastIndex, match.index) });
        }
        // The tag / comment itself
        segments.push({ type: 'tag', value: match[0] });
        lastIndex = match.index + match[0].length;
    }

    // Trailing text after last tag
    if (lastIndex < html.length) {
        segments.push({ type: 'text', value: html.slice(lastIndex) });
    }

    return segments;
}

// ─────────────────────────────────────────────────────────────
// CLASSIFICATION HELPERS
// ─────────────────────────────────────────────────────────────

function classifyCodePoint(codePoint) {
    if (
        (codePoint >= 0x1F600 && codePoint <= 0x1F64F) ||
        (codePoint >= 0x1F300 && codePoint <= 0x1F5FF) ||
        (codePoint >= 0x1F680 && codePoint <= 0x1F6FF) ||
        (codePoint >= 0x1F900 && codePoint <= 0x1F9FF) ||
        (codePoint >= 0x1FA00 && codePoint <= 0x1FAFF) ||
        (codePoint >= 0x2600  && codePoint <= 0x27BF)  ||
        (codePoint >= 0x1F1E6 && codePoint <= 0x1F1FF) ||
        (codePoint >= 0x1F000 && codePoint <= 0x1F02F) ||
        (codePoint >= 0x1F0A0 && codePoint <= 0x1F0FF) ||
        (codePoint >= 0x1F3FB && codePoint <= 0x1F3FF) ||
        (codePoint >= 0x1F700 && codePoint <= 0x1F77F) ||
        (codePoint >= 0x1F780 && codePoint <= 0x1F7FF) ||
        (codePoint >= 0x1F800 && codePoint <= 0x1F8FF) ||
        (codePoint >= 0x1FA70 && codePoint <= 0x1FAFF) ||
        codePoint === 0x200D ||
        codePoint === 0xFE0F
    ) return 'emoji';

    if (
        codePoint === 0x0024 ||
        (codePoint >= 0x00A2 && codePoint <= 0x00A5) ||
        (codePoint >= 0x20A0 && codePoint <= 0x20CF) ||
        (codePoint >= 0xFFE0 && codePoint <= 0xFFE6) ||
        codePoint === 0xFDFC ||
        codePoint === 0xFE69 ||
        codePoint === 0xFF04
    ) return 'currency';

    if (codePoint >= 0x4E00 && codePoint <= 0x9FFF) return 'cjk';
    if (codePoint >= 0x0600 && codePoint <= 0x06FF) return 'arabic';
    if (codePoint >= 0x0400 && codePoint <= 0x04FF) return 'cyrillic';
    if (codePoint >= 0x0900 && codePoint <= 0x097F) return 'devanagari';
    return 'other';
}

function isNonLatin(char) {
    if (!char) return false;
    const cp = char.codePointAt(0);
    return cp > 0x024F || cp < 0x0020;
}

function isEmoji(char) {
    if (!char) return false;
    return classifyCodePoint(char.codePointAt(0)) === 'emoji';
}

function isCurrency(char) {
    if (!char) return false;
    return classifyCodePoint(char.codePointAt(0)) === 'currency';
}

// ─────────────────────────────────────────────────────────────
// ENCODE / DECODE PLACEHOLDERS
// ─────────────────────────────────────────────────────────────

function encodePlaceholder(grapheme) {
    const category = classifyCodePoint(grapheme.codePointAt(0));
    const base64   = Buffer.from(grapheme, 'utf-8').toString('base64');
    return `[Unicode:${category}:${base64}]`;
}

function decodePlaceholder(placeholder) {
    const inner    = placeholder.slice(9, -1);
    const colonIdx = inner.indexOf(':');
    const base64   = inner.slice(colonIdx + 1);
    return Buffer.from(base64, 'base64').toString('utf-8');
}

// ─────────────────────────────────────────────────────────────
// CORE STRING FUNCTIONS
// ─────────────────────────────────────────────────────────────

function replaceNonLatin(input) {
    if (input == null) return '';
    const chars  = Array.from(input);
    const result = [];
    let i = 0;

    while (i < chars.length) {
        const char    = chars[i];
        let grapheme  = char;

        // Accumulate ZWJ sequences and skin-tone modifiers
        while (
            i + 1 < chars.length &&
            (chars[i + 1].codePointAt(0) === 0x200D ||
             chars[i + 1].codePointAt(0) === 0xFE0F ||
             (chars[i + 1].codePointAt(0) >= 0x1F3FB &&
              chars[i + 1].codePointAt(0) <= 0x1F3FF))
        ) {
            i++;
            grapheme += chars[i];
        }

        if (isNonLatin(grapheme[0]) || grapheme.length > 1) {
            result.push(encodePlaceholder(grapheme));
        } else {
            result.push(grapheme);
        }
        i++;
    }

    return result.join('');
}

function restoreNonLatin(input) {
    if (input == null) return '';
    return input.replace(PLACEHOLDER_REGEX, (match) => {
        try {
            return decodePlaceholder(match);
        } catch (e) {
            return match;
        }
    });
}

function removeNonLatin(input) {
    if (!input) return '';
    return input.replace(NON_LATIN_REGEX, '');
}

function removeEmojis(input) {
    if (!input) return '';
    return input.replace(EMOJI_REGEX, '');
}

function removeCurrencySymbols(input) {
    if (!input) return '';
    return input.replace(CURRENCY_REGEX, '');
}

// ─────────────────────────────────────────────────────────────
// OBJECT-LEVEL OPERATIONS
// ─────────────────────────────────────────────────────────────

function processObject(obj, mode = 'replace') {
    const json    = JSON.stringify(obj);
    const cleaned = mode === 'replace' ? replaceNonLatin(json) : removeNonLatin(json);
    return JSON.parse(cleaned);
}

function restoreObject(obj) {
    const json     = JSON.stringify(obj);
    const restored = restoreNonLatin(json);
    return JSON.parse(restored);
}

// ─────────────────────────────────────────────────────────────
// HTML-AWARE OPERATIONS  ← NEW
// ─────────────────────────────────────────────────────────────

/**
 * Encode non-Latin characters (emojis, currency symbols, Arabic, CJK, etc.)
 * found in the **text nodes** of an HTML string to [Unicode:category:base64]
 * placeholders — while leaving all HTML tags, attributes, URLs, comments,
 * and HTML entities completely untouched.
 *
 * This is the function to call before storing an HTML email template in a
 * database that cannot handle the raw Unicode characters.
 *
 * Example:
 *   Input : '<p>📲 Start with <strong>₹100</strong></p>'
 *   Output: '<p>[Unicode:emoji:8J+Tsg==] Start with <strong>[Unicode:currency:4oK5]100</strong></p>'
 *
 * @param {string} html - Raw HTML string that may contain emojis / special chars
 * @returns {string}    - HTML with non-Latin text-node chars replaced by placeholders
 */
function encodeHtmlNonLatin(html) {
    if (html == null) return '';

    return segmentHtml(html)
        .map(segment => {
            if (segment.type === 'tag') {
                // Never touch tags or their attributes
                return segment.value;
            }
            // Only encode text nodes
            return replaceNonLatin(segment.value);
        })
        .join('');
}

/**
 * Decode all [Unicode:category:base64] placeholders back to their original
 * characters throughout an HTML string (tags + text nodes).
 *
 * Safe to call on any string — non-matching content is returned unchanged.
 *
 * This is the function to call after retrieving an HTML email template from
 * the database and before sending / rendering it.
 *
 * Example:
 *   Input : '<p>[Unicode:emoji:8J+Tsg==] Start with <strong>[Unicode:currency:4oK5]100</strong></p>'
 *   Output: '<p>📲 Start with <strong>₹100</strong></p>'
 *
 * @param {string} html - HTML string containing [Unicode:...] placeholders
 * @returns {string}    - Original HTML with all Unicode characters restored
 */
function decodeHtmlNonLatin(html) {
    if (html == null) return '';
    // Placeholders never appear inside tag syntax, so a single global
    // replace across the whole string is both correct and efficient.
    return restoreNonLatin(html);
}

/**
 * Encode only specific character classes from HTML text nodes.
 * Useful when you only want to encode emojis but keep currency symbols raw,
 * or vice-versa.
 *
 * @param {string} html
 * @param {Object} options
 * @param {boolean} [options.emojis=true]    - Encode emoji characters
 * @param {boolean} [options.currency=true]  - Encode currency symbols
 * @param {boolean} [options.nonLatin=true]  - Encode all other non-Latin chars
 * @returns {string}
 */
function encodeHtmlSelective(html, options = {}) {
    const { emojis = true, currency = true, nonLatin = true } = options;
    if (html == null) return '';

    return segmentHtml(html)
        .map(segment => {
            if (segment.type === 'tag') return segment.value;

            let text = segment.value;
            const chars  = Array.from(text);
            const result = [];
            let i = 0;

            while (i < chars.length) {
                const char   = chars[i];
                let grapheme = char;

                // Accumulate ZWJ sequences
                while (
                    i + 1 < chars.length &&
                    (chars[i + 1].codePointAt(0) === 0x200D ||
                     chars[i + 1].codePointAt(0) === 0xFE0F ||
                     (chars[i + 1].codePointAt(0) >= 0x1F3FB &&
                      chars[i + 1].codePointAt(0) <= 0x1F3FF))
                ) {
                    i++;
                    grapheme += chars[i];
                }

                const cp  = grapheme.codePointAt(0);
                const cat = classifyCodePoint(cp);
                const shouldEncode =
                    (cat === 'emoji'    && emojis)   ||
                    (cat === 'currency' && currency)  ||
                    (cat !== 'emoji' && cat !== 'currency' && isNonLatin(grapheme[0]) && nonLatin);

                if (shouldEncode || grapheme.length > 1) {
                    result.push(encodePlaceholder(grapheme));
                } else {
                    result.push(grapheme);
                }
                i++;
            }

            return result.join('');
        })
        .join('');
}

/**
 * Strip non-Latin characters from HTML text nodes entirely (no placeholders).
 * Tags and attributes are preserved.
 *
 * @param {string} html
 * @returns {string}
 */
function stripHtmlNonLatin(html) {
    if (html == null) return '';
    return segmentHtml(html)
        .map(segment =>
            segment.type === 'tag' ? segment.value : removeNonLatin(segment.value)
        )
        .join('');
}

/**
 * Scan an HTML string and return a report of all non-Latin characters found
 * in text nodes, with their position, category, and base64 encoding.
 * Useful for debugging or auditing templates before storage.
 *
 * @param {string} html
 * @returns {Array<{char: string, category: string, base64: string, textContext: string}>}
 */
function auditHtmlUnicode(html) {
    if (html == null) return [];

    const report = [];

    segmentHtml(html).forEach(segment => {
        if (segment.type === 'tag') return;

        const chars = Array.from(segment.value);
        let i = 0;
        while (i < chars.length) {
            const char   = chars[i];
            let grapheme = char;

            while (
                i + 1 < chars.length &&
                (chars[i + 1].codePointAt(0) === 0x200D ||
                 chars[i + 1].codePointAt(0) === 0xFE0F ||
                 (chars[i + 1].codePointAt(0) >= 0x1F3FB &&
                  chars[i + 1].codePointAt(0) <= 0x1F3FF))
            ) {
                i++;
                grapheme += chars[i];
            }

            if (isNonLatin(grapheme[0]) || grapheme.length > 1) {
                report.push({
                    char       : grapheme,
                    category   : classifyCodePoint(grapheme.codePointAt(0)),
                    base64     : Buffer.from(grapheme, 'utf-8').toString('base64'),
                    textContext: segment.value.slice(0, 60).replace(/\s+/g, ' ').trim(),
                });
            }
            i++;
        }
    });

    return report;
}

// ─────────────────────────────────────────────────────────────
// LEGACY ALIASES
// ─────────────────────────────────────────────────────────────

function replaceEmoji(input)           { return replaceNonLatin(input); }
function restoreEmoji(input)           { return restoreNonLatin(input); }
function removeEmojisFromObject(input) { return processObject(input, 'remove'); }
function getEmojis()                   { return []; }

// ─────────────────────────────────────────────────────────────
// EXPORTS
// ─────────────────────────────────────────────────────────────

module.exports = {
    // Regex constants
    EMOJI_REGEX,
    CURRENCY_REGEX,
    NON_LATIN_REGEX,
    UNICODE_SPECIAL_REGEX,

    // Classification
    classifyCodePoint,
    isEmoji,
    isCurrency,
    isNonLatin,

    // Core encode/decode
    encodePlaceholder,
    decodePlaceholder,

    // String-level operations
    replaceNonLatin,
    restoreNonLatin,
    removeNonLatin,
    removeEmojis,
    removeCurrencySymbols,

    // Object-level operations
    processObject,
    restoreObject,

    // ── HTML-aware operations (NEW) ──────────────────────────
    encodeHtmlNonLatin,    // encode emojis/symbols in text nodes only → store to DB
    decodeHtmlNonLatin,    // decode placeholders back → use before sending email
    encodeHtmlSelective,   // encode only chosen categories (emoji | currency | nonLatin)
    stripHtmlNonLatin,     // remove non-Latin from text nodes entirely
    auditHtmlUnicode,      // scan & report all non-Latin chars found in HTML
    segmentHtml,           // low-level: split HTML into tag/text segments

    // Legacy aliases
    replaceEmoji,
    restoreEmoji,
    removeEmojisFromObject,
    getEmojis,
};
