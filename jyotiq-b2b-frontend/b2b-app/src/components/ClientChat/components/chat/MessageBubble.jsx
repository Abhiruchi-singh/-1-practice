import React from 'react';
import { FileText, Download, ExternalLink, AlertCircle } from 'lucide-react';
import AudioMessagePlayer from './AudioMessagePlayer';
import ChatImageMessage from './ChatImageMessage';
import MessageStatusTicks from './MessageStatusTicks';
import { MESSAGE_DELIVERY_STATUS } from '../../../../utils/whatsappMessageStatus';

const getSafeUrl = (url) => {
  if (!url || typeof url !== 'string') return null;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('/')) {
    return url;
  }
  // Prevent file:/// rendering
  return null;
};

const MessageBubble = ({ message: rawMessage, fromMe }) => {
  const message = { ...rawMessage, url: getSafeUrl(rawMessage.url) };
  const isTemplate = message.type === 'template';
  const isVideo = message.type === 'video' || message.headerFormat === 'VIDEO';
  const isAudio = message.type === 'audio' || message.type === 'voice';
  const isDocument = message.type === 'document' || message.headerFormat === 'DOCUMENT';
  const isOrder = message.type === 'order_review' || !!message.order_id;
  const isCatalogue = message.type === 'catalogue';
  const isVideoUrl = (url) => url && /\.(mp4|webm)(\?|$)/i.test(url);
  const mediaSrc = message.url || (typeof message.content === 'string' && message.content.startsWith('http') ? message.content : null);
  const isImage = (message.type === 'image' || (message.type === 'media' && mediaSrc && !isVideoUrl(mediaSrc))) && Boolean(mediaSrc);
  const isText = !isTemplate && !isImage && !isVideo && !isAudio && !isDocument && !isOrder && !isCatalogue;
  const audioSrc = message.url || (isAudio ? message.content : null);
  const imageSrc = isImage ? mediaSrc : null;
  const imageCaption = isImage && message.content && !message.content.startsWith('http') ? message.content : null;

  const formatText = (text) => {
    if (!text || typeof text !== 'string') return text || '';
    return text.split(/(\*[^*]+\*|_[^_]+_)/g).map((part, i) => {
      if (part.startsWith('*') && part.endsWith('*')) return <strong key={i} className="font-semibold">{part.slice(1, -1)}</strong>;
      if (part.startsWith('_') && part.endsWith('_')) return <em key={i} className="italic opacity-90">{part.slice(1, -1)}</em>;
      return part;
    });
  };

  const decodeEmojis = (text) => {
    if (!text || typeof text !== 'string') return text;
    return text.replace(/\[Emoji:([^\]]+)\]/g, (match, b64) => {
      try {
        return decodeURIComponent(escape(atob(b64)));
      } catch {
        return match;
      }
    });
  };

  const rawText = decodeEmojis(message.content);
  const emojiRegex = /^(\u00a9|\u00ae|[\u2000-\u3300]|\ud83c[\ud000-\udfff]|\ud83d[\ud000-\udfff]|\ud83e[\ud000-\udfff])+$/g;
  const isOnlyEmojis = typeof rawText === 'string' && rawText.trim().match(emojiRegex);
  const isFailed = message.status === MESSAGE_DELIVERY_STATUS.FAILED;

  const renderFailedHint = () =>
    fromMe && isFailed ? (
      <div className="flex items-center gap-1 mt-1 text-[11px] text-[#e53935] font-medium">
        <AlertCircle size={12} strokeWidth={2.5} aria-hidden />
        <span>Message not delivered</span>
      </div>
    ) : null;

  const isAudioOnly = isAudio && !isText && !isDocument && !message.buttons?.length;
  const isImageOnly = isImage && !imageCaption && !isDocument && !message.buttons?.length && !message.reply_to;
  const isSimpleTextBubble =
    isText &&
    !message.reply_to &&
    !message.order_id &&
    !message.buttons?.length &&
    !message.url &&
    !isDocument &&
    !isImage &&
    !isAudio;

  const bubbleClass = fromMe
    ? 'bg-[#EBF5FF] text-[#111b21] rounded-tr-none border border-[#bfdbfe]'
    : 'bg-white text-[#111b21] border border-[#e9edef] rounded-tl-none';

  const formattedTime = new Date(message.timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const renderInlineMeta = (tickSize = 16, extraClass = '') => (
    <span
      className={`inline-flex items-center gap-[3px] float-right ml-2 mt-[3px] -mb-[1px] select-none ${extraClass}`}
    >
      <span className="text-[11px] text-[#667781] tabular-nums leading-none shrink-0">
        {formattedTime}
      </span>
      {fromMe && <MessageStatusTicks status={message.status} size={tickSize} />}
    </span>
  );

  const renderButtons = () => {
    if (!message.buttons?.length) return null;
    return (
      <div className={`flex flex-col border-t ${fromMe ? 'border-[#bfdbfe]' : 'border-[#e9edef]'}`}>
        {message.buttons.map((btn, i) => {
          const label = typeof btn === 'string' ? btn : (btn.text || btn.title);
          const url = typeof btn === 'object' ? btn.url : null;
          const isNavigableUrl = url && /^https?:\/\//i.test(url);
          const className = `w-full py-2.5 px-3 text-[13px] font-normal text-[#1e40af] hover:bg-black/[0.03] transition-colors flex items-center justify-center gap-2 ${
            i > 0 ? `border-t ${fromMe ? 'border-[#bfdbfe]' : 'border-[#e9edef]'}` : ''
          }`;

          if (isNavigableUrl) {
            return (
              <a
                key={i}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className={className}
              >
                <ExternalLink size={14} className="shrink-0 opacity-80" />
                <span className="truncate">{label}</span>
              </a>
            );
          }

          return (
            <button key={i} type="button" className={className}>
              {label}
            </button>
          );
        })}
      </div>
    );
  };

  const renderTimestamp = () => (
    <div className={`flex items-center gap-1 px-3 pb-1.5 pt-0.5 ${fromMe ? 'justify-end' : 'justify-start'}`}>
      <span className="text-[10px] text-[#667781] tabular-nums">{formattedTime}</span>
      {fromMe && <MessageStatusTicks status={message.status} />}
    </div>
  );

  if (isSimpleTextBubble) {
    return (
      <div className={`flex flex-col mb-1 ${fromMe ? 'items-end' : 'items-start'}`}>
        <div
          className={`relative w-fit max-w-[min(100%,28rem)] rounded-lg shadow-sm px-[9px] pt-[6px] pb-[5px] ${bubbleClass}`}
        >
          {isOnlyEmojis ? (
            <>
              <p className="text-[2.5rem] leading-none break-words whitespace-pre-wrap">{formatText(rawText)}</p>
              <div className={`flex items-center gap-[3px] mt-1 ${fromMe ? 'justify-end' : 'justify-start'}`}>
                <span className="text-[11px] text-[#667781] tabular-nums leading-none">{formattedTime}</span>
                {fromMe && <MessageStatusTicks status={message.status} size={16} />}
              </div>
            </>
          ) : (
            <p className="text-[14.2px] leading-[19px] break-words whitespace-pre-wrap text-[#111b21]">
              {formatText(rawText)}
              {renderInlineMeta(16)}
            </p>
          )}
        </div>
        {renderFailedHint()}
      </div>
    );
  }

  if (isTemplate) {
    return (
      <div className={`flex flex-col mb-1 ${fromMe ? 'items-end' : 'items-start'}`}>
        <div className={`max-w-[280px] min-w-[200px] rounded-lg overflow-hidden shadow-sm ${bubbleClass}`}>
          {message.url && (
            <div className={`w-full shrink-0 ${isDocument ? '' : 'bg-[#e9edef] h-[180px] overflow-hidden'}`}>
              {isVideo || isVideoUrl(message.url) ? (
                <video src={message.url} controls className="h-full w-full object-cover bg-black" />
              ) : isDocument ? (
                <div className="flex flex-col items-center justify-center p-4 bg-[#f0f2f5] border-b border-[#d1d7db]">
                  <div className="w-10 h-10 bg-white rounded-lg shadow-sm flex items-center justify-center mb-2">
                    <FileText size={20} className="text-[#e53935]" />
                  </div>
                  <a href={message.url} target="_blank" rel="noreferrer" className="text-[12px] font-medium text-[#027eb5] hover:underline">
                    View Document
                  </a>
                </div>
              ) : (
                <img
                  src={message.url}
                  alt="Template media"
                  className="h-full w-full object-cover cursor-pointer"
                  onClick={() => window.open(message.url, '_blank')}
                />
              )}
            </div>
          )}

          {(message.content || message.footer) && (
            <div className="px-3 pt-2 pb-1">
              {message.content && (
                <p className="text-[14px] font-normal leading-[1.35] break-words whitespace-pre-wrap text-[#111b21]">
                  {formatText(rawText)}
                </p>
              )}
              {message.footer && (
                <p className="text-[12px] text-[#8696a0] mt-2 leading-snug">{message.footer}</p>
              )}
            </div>
          )}

          {renderTimestamp()}
          {renderButtons()}
        </div>
        {renderFailedHint()}
      </div>
    );
  }

  if (isImageOnly) {
    return (
      <div className={`flex flex-col mb-1 ${fromMe ? 'items-end' : 'items-start'}`}>
        <ChatImageMessage
          src={imageSrc}
          timestamp={message.timestamp}
          fromMe={fromMe}
          status={message.status}
          showMeta
        />
        {renderFailedHint()}
      </div>
    );
  }

  return (
    <div className={`flex flex-col mb-1 ${fromMe ? 'items-end' : 'items-start'}`}>
      <div
        className={`relative w-fit max-w-[min(100%,28rem)] overflow-hidden transition-all shadow-sm rounded-lg
          ${isAudioOnly ? `min-w-[240px] ${fromMe ? 'rounded-tr-none' : 'rounded-tl-none'}` : ''}
          ${bubbleClass}`}
      >
        {message.reply_to && (
          <div className={`m-2 p-2 rounded-lg border-l-4 text-[10px] ${fromMe ? 'bg-black/5 border-slate-400/30 text-slate-500' : 'bg-white/40 border-slate-300 text-slate-500'} mb-0`}>
            <p className="font-bold mb-0.5 truncate uppercase tracking-tight">Reference</p>
            <p className="truncate opacity-90">{message.reply_to}</p>
          </div>
        )}

        {message.order_id && (
          <div className="px-4 py-2 border-b border-slate-200/30 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">ID: #{message.order_id}</span>
            <FileText size={10} className="opacity-40" />
          </div>
        )}

        <div className={isAudioOnly ? 'px-3 py-2.5 relative pb-6' : 'px-3 py-2'}>
          {message.url && !isAudio && !isImage && (
            <div className={`mb-3 w-full shrink-0 ${isDocument ? '' : 'h-[180px] overflow-hidden rounded-xl border border-white/20 shadow-sm bg-[#e9edef]'}`}>
              {isVideo || isVideoUrl(message.url) ? (
                <video src={message.url} controls className="h-full w-full object-cover bg-black" />
              ) : isDocument ? (
                <div className="flex flex-col items-center justify-center p-4 bg-[#f0f2f5] rounded-xl border border-[#d1d7db]">
                  <div className="w-10 h-10 bg-white rounded-lg shadow-sm flex items-center justify-center mb-2">
                    <FileText size={20} className="text-[#e53935]" />
                  </div>
                  <a href={message.url} target="_blank" rel="noreferrer" className="text-[12px] font-medium text-[#027eb5] hover:underline">
                    View Document
                  </a>
                </div>
              ) : (
                <img
                  src={message.url}
                  alt="Header asset"
                  className="h-full w-full object-cover cursor-pointer hover:opacity-90 transition-opacity"
                  onClick={() => window.open(message.url, '_blank')}
                />
              )}
            </div>
          )}

          {isImage && imageSrc && (
            <ChatImageMessage src={imageSrc} />
          )}

          {imageCaption && (
            <p className={`mt-2 px-3 text-[13px] font-normal leading-normal break-words whitespace-pre-wrap ${fromMe ? 'text-[#111b21]' : 'text-[#111b21]'}`}>
              {formatText(decodeEmojis(imageCaption))}
            </p>
          )}

          {isAudio && audioSrc && (
            <AudioMessagePlayer src={audioSrc} fromMe={fromMe} />
          )}

          {isText && (
            <p className={`${isOnlyEmojis ? 'text-[2.5rem] leading-none' : 'text-[14.2px] leading-[19px]'} break-words whitespace-pre-wrap text-[#111b21]`}>
              {formatText(rawText)}
              {!isOnlyEmojis && renderInlineMeta(16)}
            </p>
          )}

          {isDocument && (
            <div className={`flex items-center gap-4 p-2.5 rounded-xl ${fromMe ? 'bg-white/10' : 'bg-slate-50'}`}>
              <div className={`p-2 rounded-xl ${fromMe ? 'bg-white/20' : 'bg-white shadow-sm border border-slate-100'}`}>
                <FileText size={16} strokeWidth={2.5} className={fromMe ? 'text-white' : 'text-[#2D5BFF]'} />
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-[11px] font-black truncate uppercase tracking-tight ${fromMe ? 'text-white' : 'text-slate-900'}`}>
                  {message.filename || 'Resource_node.pdf'}
                </p>
                <p className={`text-[9px] font-black opacity-60 uppercase tracking-widest ${fromMe ? 'text-white' : 'text-slate-400'}`}>
                  {message.size || '1.2 MB'}
                </p>
              </div>
              <button type="button" className={`p-2 rounded-xl hover:bg-black/5 transition-all ${fromMe ? 'text-white' : 'text-slate-400'}`}>
                <Download size={14} strokeWidth={3} />
              </button>
            </div>
          )}

          {message.buttons && message.buttons.length > 0 && !isTemplate && (
            <div className={`mt-3 pt-3 border-t ${fromMe ? 'border-white/10' : 'border-slate-200/30'} flex flex-col gap-2`}>
              {message.buttons.map((btn, i) => {
                const label = typeof btn === 'string' ? btn : (btn.text || btn.title);
                return (
                  <button
                    key={i}
                    type="button"
                    className={`w-full py-2.5 rounded-xl text-[11px] font-bold uppercase tracking-widest transition-all
                      ${fromMe
                        ? 'bg-black/25 text-white hover:bg-black/40 border border-white/10'
                        : 'bg-slate-900/10 text-slate-900 border border-slate-200/50 hover:bg-slate-900/20'
                      }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}

          {(isAudioOnly || isOnlyEmojis || !isText) && (
            <div className={`flex items-center gap-1 ${
              isAudioOnly
                ? 'absolute bottom-1.5 right-2.5'
                : `mt-1.5 ${fromMe ? 'justify-end' : 'justify-start'}`
            }`}>
              <span className={`tabular-nums leading-none ${
                isAudioOnly ? 'text-[10px] text-[#667781]/90' : 'text-[11px] text-[#667781]'
              }`}>
                {formattedTime}
              </span>
              {fromMe && <MessageStatusTicks status={message.status} size={isAudioOnly ? 12 : 16} />}
            </div>
          )}
        </div>
      </div>
      {renderFailedHint()}
    </div>
  );
};

export default MessageBubble;
