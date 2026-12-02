/**
 * campaignPacing.js
 *
 * Implements bounded pacing and random jitter between successive outbound WhatsApp campaign sends.
 * Helps shape broadcast request traffic into Meta Graph API to prevent back-to-back spam burst signatures.
 *
 * Bounds: 500ms to 1200ms by default.
 * Provides channel-level sequencing (via in-memory last-send map) to coordinate concurrent sends
 * across campaigns sharing the same sender phone number or WABA within this Node instance.
 *
 * Note: Pacing is an in-process rate-shaping mechanism, not a guarantee against Meta policy enforcement.
 * In a distributed, multi-worker cluster environment across independent OS processes/containers,
 * true global rate limiting requires an external coordinator (e.g., Redis).
 */

const lastSendTimeByChannel = new Map();

function getRandomJitterDelay(minMs = 500, maxMs = 1200, randomFn = Math.random) {
    const min = Math.ceil(minMs);
    const max = Math.floor(maxMs);
    if (min >= max) return min;
    return Math.floor(randomFn() * (max - min + 1)) + min;
}

function defaultSleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function _clearChannelPacingForTesting() {
    lastSendTimeByChannel.clear();
}

/**
 * Computes pacing bounds to spread a given number of recipients over a time window.
 *
 * @param {Object} params
 * @param {number} params.totalRecipients - Total recipient count in campaign batch
 * @param {number} [params.spreadHours] - Optional window in hours
 * @param {number} [params.spreadSeconds] - Optional window in seconds
 * @param {number} [params.minMs=500] - Hard floor in ms
 * @param {number} [params.maxMs=1200] - Hard ceiling in ms if no window specified
 * @returns {{ minMs: number, maxMs: number }}
 */
function calculateWindowPacing({ totalRecipients, spreadHours, spreadSeconds, minMs = 500, maxMs = 1200 } = {}) {
    const totalSec = (spreadHours ? Number(spreadHours) * 3600 : 0) || Number(spreadSeconds) || 0;
    const count = Number(totalRecipients) || 0;

    if (!totalSec || count <= 1) {
        return { minMs, maxMs };
    }

    const targetIntervalMs = Math.round((totalSec * 1000) / count);
    // Bounded jitter: +/- 15% variance around the calculated window slot
    const computedMin = Math.max(minMs, Math.round(targetIntervalMs * 0.85));
    const computedMax = Math.max(computedMin + 50, Math.round(targetIntervalMs * 1.15));

    return { minMs: computedMin, maxMs: computedMax };
}

async function applySendPacing(options = {}) {
    if (options.dryRun || (process.env.NODE_ENV === 'test' && !options.sleepFn && !options.forceDelay)) {
        return 0;
    }

    let minMs = options.minMs !== undefined ? options.minMs : 500;
    let maxMs = options.maxMs !== undefined ? options.maxMs : 1200;

    if (options.totalRecipients && (options.spreadHours || options.spreadSeconds)) {
        const windowBounds = calculateWindowPacing({
            totalRecipients: options.totalRecipients,
            spreadHours: options.spreadHours,
            spreadSeconds: options.spreadSeconds,
            minMs,
            maxMs
        });
        minMs = windowBounds.minMs;
        maxMs = windowBounds.maxMs;
    }

    const sleepFn = options.sleepFn || defaultSleep;
    const randomFn = options.randomFn || Math.random;
    const channelKey = options.channelKey ? String(options.channelKey) : null;
    const nowFn = options.nowFn || Date.now;

    const targetDelay = getRandomJitterDelay(minMs, maxMs, randomFn);

    if (channelKey && lastSendTimeByChannel.has(channelKey)) {
        const lastSend = lastSendTimeByChannel.get(channelKey);
        const elapsed = nowFn() - lastSend;
        const remaining = targetDelay - elapsed;
        const actualSleep = remaining > 0 ? remaining : 0;
        if (actualSleep > 0) {
            await sleepFn(actualSleep);
        }
        lastSendTimeByChannel.set(channelKey, nowFn());
        return actualSleep;
    }

    await sleepFn(targetDelay);
    if (channelKey) {
        lastSendTimeByChannel.set(channelKey, nowFn());
    }
    return targetDelay;
}

module.exports = {
    getRandomJitterDelay,
    calculateWindowPacing,
    applySendPacing,
    _clearChannelPacingForTesting,
    _lastSendTimeByChannel: lastSendTimeByChannel
};
