import React, { useState } from 'react';
import { X, Link2, Video, Copy, Check, ExternalLink } from 'lucide-react';

// ── Meeting Link Modal ────────────────────────────────────────────────────────
const MeetingLinkModal = ({ isOpen, onClose, meetLink, clientName }) => {
    const [copied, setCopied] = useState(false);
    if (!isOpen) return null;

    const handleCopy = async () => {
        try { await navigator.clipboard.writeText(meetLink); }
        catch {
            const el = document.createElement('textarea');
            el.value = meetLink; document.body.appendChild(el);
            el.select(); document.execCommand('copy'); document.body.removeChild(el);
        }
        setCopied(true); setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                <button onClick={onClose} className="absolute top-4 right-4 z-10 p-2 rounded-full text-[#8696a0] hover:text-[#111b21] hover:bg-[#f0f2f5] transition-all"><X size={16} /></button>
                <div className="bg-gradient-to-br from-[#dbeafe] to-[#bfdbfe] px-6 py-8 text-center border-b border-[#93c5fd]">
                    <div className="w-12 h-12 bg-[#1d4ed8] rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-sm">
                        <Link2 size={24} className="text-white" strokeWidth={2.5} />
                    </div>
                    <h3 className="text-base font-bold text-[#111b21] mb-1">Secure Meeting Link</h3>
                    <p className="text-[10px] text-[#667781] font-bold uppercase tracking-widest">Client: {clientName}</p>
                </div>
                <div className="p-6">
                    <div className="bg-[#f0f2f5] border border-[#e9edef] rounded-xl p-3 mb-4 flex items-center gap-3">
                        <Video size={14} className="text-[#8696a0] shrink-0" />
                        <span className="text-[11px] font-bold text-[#3b4a54] truncate flex-1">{meetLink}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <button onClick={handleCopy} className={`flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-[11px] uppercase tracking-widest transition-all ${copied ? 'bg-[#1d4ed8] text-white' : 'bg-[#f0f2f5] text-[#3b4a54] hover:bg-[#e9edef]'}`}>
                            {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy'}
                        </button>
                        <button onClick={() => window.open(meetLink, '_blank')} className="flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-[11px] uppercase tracking-widest bg-[#1d4ed8] text-white hover:bg-[#1e40af] transition-all shadow-sm">
                            <ExternalLink size={14} /> Connect
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MeetingLinkModal;

