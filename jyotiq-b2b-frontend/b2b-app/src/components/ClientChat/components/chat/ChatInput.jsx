import React, { useState, useRef } from 'react';
import { Send, Paperclip, LayoutGrid, Loader2 } from 'lucide-react';
import { useLanguage } from '../../../../i18n';

const ChatInput = ({
  onSendMessage,
  onSendMedia,
  onDeployTemplate,
  isSessionInactive = false,
  isSessionChecking = false,
}) => {
  const { t } = useLanguage();
  const [message, setMessage] = useState('');
  const fileInputRef = useRef(null);

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    if (isSessionInactive || isSessionChecking) return;
    if (message.trim()) {
      onSendMessage(message);
      setMessage('');
    }
  };

  const handleKeyDown = (e) => {
    if (isSessionInactive || isSessionChecking) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileUpload = (e) => {
    if (isSessionInactive || isSessionChecking) return;
    const file = e.target.files[0];
    if (file) {
      onSendMedia(file);
    }
  };

  const inputDisabled = isSessionInactive || isSessionChecking;

  return (
    <div className="cc-input">
      <div className="flex items-end gap-1.5 sm:gap-2">
        <button
          type="button"
          className="w-9 h-9 rounded-full flex items-center justify-center text-[#54656f] hover:bg-slate-200/80 transition-colors shrink-0 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
          onClick={() => fileInputRef.current?.click()}
          title={t('clientChat.uploadAttachment')}
          disabled={inputDisabled}
        >
          <Paperclip size={20} strokeWidth={2} />
        </button>
        <button
          type="button"
          className="w-9 h-9 rounded-full flex items-center justify-center text-[#54656f] hover:bg-slate-200/80 transition-colors shrink-0"
          title={t('clientChat.deployTemplate')}
          onClick={onDeployTemplate}
        >
          <LayoutGrid size={18} strokeWidth={2} />
        </button>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileUpload}
          className="hidden"
        />
        <div className="flex-1 min-w-0 bg-white rounded-lg px-3 py-2 min-h-[38px] flex items-center">
          {isSessionChecking ? (
            <div className="flex items-center gap-2 text-[#8696a0]">
              <Loader2 size={14} className="animate-spin shrink-0" />
              <span className="text-[13px]">{t('clientChat.sessionChecking')}</span>
            </div>
          ) : isSessionInactive ? (
            <button
              type="button"
              onClick={onDeployTemplate}
              className="w-full text-left text-[13px] leading-snug"
            >
              <span className="text-[#667781]">{t('clientChat.sessionInactiveHint')}</span>{' '}
              <span className="text-[#1d4ed8] font-medium hover:underline">
                {t('clientChat.sessionInactiveAction')}
              </span>
            </button>
          ) : (
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t('clientChat.typeMessage')}
              className="w-full bg-transparent border-none outline-none focus:outline-none focus-visible:outline-none focus:border-none focus:ring-0 text-[#111b21] text-[14px] font-normal leading-5 resize-none max-h-32 min-h-[22px] custom-scrollbar placeholder:text-[#8696a0]"
              rows={1}
            />
          )}
        </div>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={inputDisabled || !message.trim()}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors shrink-0 ${
            !inputDisabled && message.trim()
              ? 'bg-[#1d4ed8] text-white hover:bg-[#019b79]'
              : 'bg-slate-200 text-[#8696a0] cursor-not-allowed'
          }`}
        >
          <Send size={18} strokeWidth={2.25} />
        </button>
      </div>
    </div>
  );
};

export default ChatInput;
