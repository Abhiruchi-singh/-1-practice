import React, { useState, useRef } from 'react';
import { Send, Paperclip, LayoutGrid } from 'lucide-react';

const ChatInput = ({ onSendMessage, onSendMedia, onDeployTemplate }) => {
  const [message, setMessage] = useState('');
  const fileInputRef = useRef(null);

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    if (message.trim()) {
      onSendMessage(message);
      setMessage('');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      onSendMedia(file);
    }
  };

  return (
    <div className="bg-[#f0f2f5] border-t border-slate-200 px-3 py-2 sticky bottom-0 z-10">
      <div className="flex items-end gap-2">
        <button
          type="button"
          className="w-9 h-9 rounded-full flex items-center justify-center text-[#54656f] hover:bg-slate-200/80 transition-colors shrink-0"
          onClick={() => fileInputRef.current?.click()}
          title="Upload Attachment"
        >
          <Paperclip size={20} strokeWidth={2} />
        </button>
        <button
          type="button"
          className="w-9 h-9 rounded-full flex items-center justify-center text-[#54656f] hover:bg-slate-200/80 transition-colors shrink-0"
          title="Deploy Template"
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
        <div className="flex-1 bg-white rounded-lg px-3 py-2">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message"
            className="w-full bg-transparent border-none outline-none focus:outline-none focus-visible:outline-none focus:border-none focus:ring-0 text-[#111b21] text-[14px] font-normal leading-5 resize-none max-h-32 min-h-[22px] custom-scrollbar placeholder:text-[#8696a0]"
            rows={1}
          />
        </div>
        <button
          onClick={handleSubmit}
          disabled={!message.trim()}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors shrink-0 ${
            message.trim()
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
