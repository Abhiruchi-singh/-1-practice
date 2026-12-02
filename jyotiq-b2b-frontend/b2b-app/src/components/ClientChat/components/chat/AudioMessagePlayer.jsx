import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, Pause, Play } from 'lucide-react';

const BRAND = {
  blue: '#2D5BFF',
  blueDark: '#1e40af',
  blueTrack: '#93c5fd',
  grayTrack: '#c5cdd3',
  textMuted: '#667781',
};

const BAR_HEIGHTS = [
  6, 10, 14, 8, 16, 11, 18, 9, 15, 12, 20, 10, 17, 8, 14, 11, 19, 9, 13, 16,
  10, 18, 7, 15, 11, 17, 9, 14,
];

let activeAudioElement = null;

const formatTime = (seconds) => {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const Waveform = ({ progress, fromMe, onSeek, waveformRef }) => {
  const playedBars = progress * BAR_HEIGHTS.length;
  const unplayedColor = fromMe ? BRAND.blueTrack : BRAND.grayTrack;

  return (
    <button
      type="button"
      ref={waveformRef}
      onClick={onSeek}
      aria-label="Seek voice message"
      className="relative flex-1 h-7 flex items-center gap-[2px] cursor-pointer touch-none min-w-0 px-0.5"
    >
      {BAR_HEIGHTS.map((height, index) => {
        const isPlayed = index < Math.floor(playedBars);
        const isActive = isPlayed || (index === Math.floor(playedBars) && progress > 0);

        return (
          <span
            key={index}
            className="flex-1 max-w-[3px] rounded-full transition-colors duration-100"
            style={{
              height: `${height}px`,
              backgroundColor: isActive ? BRAND.blue : unplayedColor,
              opacity: isActive ? 1 : 0.5,
            }}
          />
        );
      })}

      <span
        className="absolute top-1/2 w-2.5 h-2.5 rounded-full border-2 border-white pointer-events-none transition-[left] duration-75 ease-linear z-10"
        style={{
          left: `clamp(4px, ${progress * 100}%, calc(100% - 4px))`,
          transform: 'translate(-50%, -50%)',
          backgroundColor: BRAND.blue,
          boxShadow: `0 1px 6px ${BRAND.blue}50`,
        }}
      />
    </button>
  );
};

const AudioMessagePlayer = ({ src, fromMe }) => {
  const audioRef = useRef(null);
  const waveformRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const progress = duration > 0 ? currentTime / duration : 0;
  const displayTime = isPlaying || currentTime > 0 ? currentTime : duration;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return undefined;

    const onLoadedMetadata = () => {
      setDuration(audio.duration);
      setIsLoading(false);
    };
    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
      if (activeAudioElement === audio) activeAudioElement = null;
    };
    const onCanPlay = () => setIsLoading(false);
    const onError = () => {
      setHasError(true);
      setIsLoading(false);
      setIsPlaying(false);
    };
    const onPause = () => {
      if (activeAudioElement === audio) setIsPlaying(false);
    };
    const onPlay = () => setIsPlaying(true);

    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('error', onError);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('play', onPlay);

    return () => {
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('error', onError);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('play', onPlay);
      if (activeAudioElement === audio) activeAudioElement = null;
    };
  }, [src]);

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || hasError) return;

    if (isPlaying) {
      audio.pause();
      if (activeAudioElement === audio) activeAudioElement = null;
      return;
    }

    if (activeAudioElement && activeAudioElement !== audio) {
      activeAudioElement.pause();
      activeAudioElement.currentTime = 0;
    }

    try {
      await audio.play();
      activeAudioElement = audio;
    } catch {
      setHasError(true);
    }
  }, [hasError, isPlaying]);

  const handleSeek = (event) => {
    const audio = audioRef.current;
    const bar = waveformRef.current;
    if (!audio || !bar || !duration) return;

    const rect = bar.getBoundingClientRect();
    const ratio = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1);
    audio.currentTime = ratio * duration;
    setCurrentTime(audio.currentTime);
  };

  if (hasError) {
    return (
      <div className="flex items-center gap-3 py-0.5">
        <div className="w-9 h-9 rounded-full shrink-0 bg-red-50 flex items-center justify-center text-red-500">
          <AlertCircle size={15} strokeWidth={2.5} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[12px] text-[#667781]">Couldn&apos;t load audio</p>
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] hover:underline"
            style={{ color: BRAND.blue }}
          >
            Open file
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5 w-full select-none">
      <audio ref={audioRef} src={src} preload="metadata" />

      <button
        type="button"
        onClick={togglePlay}
        disabled={isLoading}
        aria-label={isPlaying ? 'Pause' : 'Play'}
        className="relative flex items-center justify-center w-9 h-9 rounded-full shrink-0 text-white transition-transform hover:scale-105 active:scale-95 disabled:opacity-60"
        style={{
          background: `linear-gradient(160deg, ${BRAND.blue} 0%, ${BRAND.blueDark} 100%)`,
          boxShadow: `0 2px 8px ${BRAND.blue}40`,
        }}
      >
        {isLoading ? (
          <Loader2 size={16} className="animate-spin" />
        ) : isPlaying ? (
          <Pause size={15} fill="currentColor" strokeWidth={0} />
        ) : (
          <Play size={15} fill="currentColor" strokeWidth={0} className="ml-0.5" />
        )}
      </button>

      <Waveform
        progress={progress}
        fromMe={fromMe}
        onSeek={handleSeek}
        waveformRef={waveformRef}
      />

      <span
        className="text-[11px] tabular-nums shrink-0 min-w-[32px] text-right leading-none"
        style={{ color: BRAND.textMuted }}
      >
        {formatTime(displayTime)}
      </span>
    </div>
  );
};

export default AudioMessagePlayer;
