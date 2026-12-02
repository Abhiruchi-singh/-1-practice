import React, { useCallback, useEffect, useState } from 'react';
import { Check, CheckCheck, Download, ImageOff, Loader2, X, ZoomIn } from 'lucide-react';

const BRAND_BLUE = '#2D5BFF';
const MAX_W = 300;
const MAX_H = 360;
const MIN_H = 140;

const getFilename = (src) => {
  try {
    const name = new URL(src).pathname.split('/').pop();
    return name && name.includes('.') ? name : 'image.jpg';
  } catch {
    return 'image.jpg';
  }
};

const computeDisplaySize = (naturalW, naturalH) => {
  if (!naturalW || !naturalH) return { width: MAX_W, height: MIN_H };

  const ratio = naturalW / naturalH;
  let width = MAX_W;
  let height = width / ratio;

  if (height > MAX_H) {
    height = MAX_H;
    width = height * ratio;
  }
  if (height < MIN_H) {
    height = MIN_H;
    width = height * ratio;
  }

  return { width: Math.round(width), height: Math.round(height) };
};

const downloadImage = async (src) => {
  const filename = getFilename(src);
  try {
    const response = await fetch(src);
    if (!response.ok) throw new Error('Fetch failed');
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
  } catch {
    const anchor = document.createElement('a');
    anchor.href = src;
    anchor.download = filename;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }
};

const ImageLightbox = ({ src, alt, onClose, onDownload, isDownloading }) => {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/92 backdrop-blur-sm p-4 sm:p-8"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Image preview"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close preview"
        className="absolute top-4 right-4 flex items-center justify-center w-10 h-10 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
      >
        <X size={20} strokeWidth={2} />
      </button>

      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onDownload();
        }}
        disabled={isDownloading}
        aria-label="Download image"
        className="absolute top-4 left-4 flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 text-white text-[13px] font-medium hover:bg-white/20 transition-colors disabled:opacity-60"
      >
        {isDownloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
        Download
      </button>

      <img
        src={src}
        alt={alt}
        onClick={(event) => event.stopPropagation()}
        className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl select-none"
        draggable={false}
      />
    </div>
  );
};

const ChatImageMessage = ({
  src,
  alt = 'Shared image',
  timestamp,
  fromMe = false,
  status = 'delivered',
  showMeta = false,
}) => {
  const [loaded, setLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [displaySize, setDisplaySize] = useState({ width: MAX_W, height: MIN_H });

  const handleDownload = useCallback(async (event) => {
    event?.stopPropagation?.();
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      await downloadImage(src);
    } finally {
      setIsDownloading(false);
    }
  }, [isDownloading, src]);

  const handleImageLoad = (event) => {
    const { naturalWidth, naturalHeight } = event.currentTarget;
    setDisplaySize(computeDisplaySize(naturalWidth, naturalHeight));
    setLoaded(true);
  };

  const formattedTime = timestamp
    ? new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  if (hasError) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-2.5 rounded-xl bg-[#f0f2f5] border border-[#e9edef]"
        style={{ width: 240, height: 160 }}
      >
        <div className="w-11 h-11 rounded-full bg-white flex items-center justify-center shadow-sm">
          <ImageOff size={22} className="text-[#8696a0]" strokeWidth={1.5} />
        </div>
        <p className="text-[13px] text-[#667781]">Couldn&apos;t load image</p>
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[12px] font-medium hover:underline"
          style={{ color: BRAND_BLUE }}
        >
          Open original
        </a>
      </div>
    );
  }

  return (
    <>
      <div
        className="relative group/image overflow-hidden rounded-xl bg-[#e9edef] shadow-sm cursor-pointer"
        style={{ width: displaySize.width, height: displaySize.height }}
        onClick={() => loaded && setLightboxOpen(true)}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            if (loaded) setLightboxOpen(true);
          }
        }}
        aria-label="Open image preview"
      >
        {/* Shimmer */}
        {!loaded && (
          <div className="absolute inset-0 z-[1] flex items-center justify-center bg-[#e9edef] animate-pulse">
            <Loader2 size={24} className="animate-spin text-[#8696a0]/70" />
          </div>
        )}

        <img
          src={src}
          alt={alt}
          onLoad={handleImageLoad}
          onError={() => setHasError(true)}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
          draggable={false}
        />

        {/* Bottom gradient — timestamp + actions */}
        <div
          className={`absolute inset-x-0 bottom-0 z-[2] flex items-end gap-2 px-2.5 pb-2 pt-10 bg-gradient-to-t from-black/55 via-black/20 to-transparent transition-opacity duration-200 ${
            showMeta ? 'justify-between' : 'justify-start'
          } ${loaded ? 'opacity-100' : 'opacity-0'}`}
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            onClick={handleDownload}
            disabled={isDownloading}
            aria-label="Download image"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium text-white bg-white/20 hover:bg-white/30 backdrop-blur-sm transition-colors disabled:opacity-60"
          >
            {isDownloading ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Download size={13} strokeWidth={2.5} />
            )}
            <span>Download</span>
          </button>

          {showMeta && (
            <div className="flex items-center gap-1 shrink-0">
              {formattedTime && (
                <span className="text-[11px] text-white/95 tabular-nums leading-none">
                  {formattedTime}
                </span>
              )}
              {fromMe && (
                <span className={status === 'read' ? 'text-[#53bdeb]' : 'text-white/75'}>
                  {status === 'read' ? (
                    <CheckCheck size={14} strokeWidth={2.5} />
                  ) : (
                    <Check size={14} strokeWidth={2.5} />
                  )}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Zoom hint on hover */}
        <div
          className={`absolute top-2.5 right-2.5 z-[2] flex items-center justify-center w-8 h-8 rounded-full bg-black/40 text-white backdrop-blur-sm transition-all duration-200 ${
            loaded ? 'opacity-0 group-hover/image:opacity-100 scale-90 group-hover/image:scale-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <ZoomIn size={15} strokeWidth={2.25} />
        </div>
      </div>

      {lightboxOpen && (
        <ImageLightbox
          src={src}
          alt={alt}
          onClose={() => setLightboxOpen(false)}
          onDownload={handleDownload}
          isDownloading={isDownloading}
        />
      )}
    </>
  );
};

export default ChatImageMessage;
