let audioContext = null;
let isPlaying = false;

const ensureAudioContext = () => {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioContext;
};

/**
 * Browsers block audio until a user gesture. Call once on the chat page so
 * later WebSocket notifications can play without being silenced.
 */
export function unlockMessageNotificationSound() {
    const unlock = () => {
        const ctx = ensureAudioContext();
        if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
        }
    };

    document.addEventListener('click', unlock, { once: true, passive: true });
    document.addEventListener('keydown', unlock, { once: true });

    return () => {
        document.removeEventListener('click', unlock);
        document.removeEventListener('keydown', unlock);
    };
}

/**
 * Soft three-note chime for incoming WhatsApp messages.
 * Guarded so rapid duplicate events do not stack sounds.
 */
export function playNewMessageNotificationSound() {
    if (isPlaying) return;

    try {
        const ctx = ensureAudioContext();
        if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
        }

        isPlaying = true;
        const startAt = ctx.currentTime;

        const playNote = (frequency, offset, duration, volume = 0.06) => {
            const oscillator = ctx.createOscillator();
            const gain = ctx.createGain();
            oscillator.type = 'triangle';
            oscillator.frequency.setValueAtTime(frequency, startAt + offset);
            gain.gain.setValueAtTime(0.0001, startAt + offset);
            gain.gain.exponentialRampToValueAtTime(volume, startAt + offset + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, startAt + offset + duration);
            oscillator.connect(gain);
            gain.connect(ctx.destination);
            oscillator.start(startAt + offset);
            oscillator.stop(startAt + offset + duration + 0.04);
        };

        playNote(587.33, 0, 0.16);
        playNote(739.99, 0.12, 0.18);
        playNote(880, 0.26, 0.22);

        window.setTimeout(() => {
            isPlaying = false;
        }, 700);
    } catch {
        isPlaying = false;
    }
}
