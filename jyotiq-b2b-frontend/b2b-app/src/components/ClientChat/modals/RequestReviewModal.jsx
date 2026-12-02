import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Eye, MessageSquare, Mail, Loader2 } from 'lucide-react';
import { useFeedbackPopup } from '../../shared/feedbackPopup';
import reviewService from '../../../services/reviewService';
import { getAuthItem } from '../../../utils/authSessionStorage.js';
import { getFeedbackReviewBaseUrl } from '../../../config/apiEndpoints.js';

// ── Request Review Modal ──────────────────────────────────────────────────────
const RequestReviewModal = ({ isOpen, onClose, user }) => {
    const popup = useFeedbackPopup();
    const [step, setStep] = useState(1);
    const [service, setService] = useState('');
    const [isSending, setIsSending] = useState(false);
    
    useEffect(() => { if (!isOpen) { setStep(1); setService(''); } }, [isOpen]);
    if (!isOpen) return null;

    const services = ['PLR Session', 'Astrology Consultancy', 'Numerology'];

    const handleSend = async () => {
        if (!user || !service) {
            popup.error('Missing required intelligence: Select client and session type.');
            return;
        }

        try {
            setIsSending(true);
            const businessStr = getAuthItem('business');
            const business = businessStr ? JSON.parse(businessStr) : {};
            const tenantId = business.id || 1;

            // Normalize mobile targeting
            const cleanMobile = user.mobile_no?.replace(/\D/g, '');
            const mobileNumber = user.country_code 
                ? `${user.country_code.replace('+', '')}${cleanMobile}`
                : `91${cleanMobile}`;

            const feedbackLink = `${getFeedbackReviewBaseUrl()}?id=${tenantId}&name=${encodeURIComponent(user.name)}`;

            const payload = { 
                mobileNumber, 
                sessionName: service, 
                feedbackLink, 
                tenantId 
            };
            
            const res = await reviewService.requestReview(payload);

            if (res && (res.responseCode === '00' || res.responseCode === 200)) {
                popup.success('System: Review request dispatched via WhatsApp.');
                onClose();
            } else {
                popup.error(res?.responseMessage || 'Dispatched Failed: Protocol rejection.');
            }
        } catch (err) {
            console.error(err);
            popup.error('System Error: Communication broadcast failed.');
        } finally {
            setIsSending(false);
        }
    };

    const getPreviewMessage = () => {
        const businessStr = getAuthItem('business');
        const business = businessStr ? JSON.parse(businessStr) : {};
        const tenantId = business.id || 1;
        const link = `${getFeedbackReviewBaseUrl()}?id=${tenantId}&name=${encodeURIComponent(user?.name || '')}`;
        
        return `Hi ${user?.name || 'Client'}, thank you for your ${service || 'session'} session. Please share your feedback here: ${link}`;
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm shadow-2xl" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-white rounded-[2rem] shadow-2xl w-full max-w-sm overflow-hidden relative border border-[#e9edef]">
                <div className="p-6 border-b border-[#e9edef] flex items-center justify-between bg-[#f0f2f5]/30">
                    <div>
                        <h3 className="text-sm font-bold text-[#111b21]">Request Feedback</h3>
                        <p className="text-[10px] text-[#8696a0] font-bold uppercase tracking-widest mt-0.5">Automated Review</p>
                    </div>
                    <button onClick={onClose} className="p-1.5 rounded-xl text-[#8696a0] hover:bg-white hover:text-[#111b21] border border-transparent hover:border-[#e9edef] transition-all"><X size={16} /></button>
                </div>
                <div className="p-8">
                    {step === 1 ? (
                        <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-6 h-6 bg-[#1d4ed8] text-white rounded-full flex items-center justify-center text-[10px] font-black shadow-sm">1</div>
                                <h4 className="text-[11px] font-black text-[#8696a0] uppercase tracking-widest">Select Session Type</h4>
                            </div>
                            <div className="space-y-2">
                                {services.map(s => (
                                    <button key={s} onClick={() => { setService(s); setStep(2); }} className={`w-full p-4 rounded-2xl text-[11px] font-bold text-left transition-all border ${service === s ? 'bg-[#1d4ed8] text-white border-[#1d4ed8] shadow-sm' : 'bg-[#f0f2f5] text-[#3b4a54] border-[#e9edef] hover:border-[#93c5fd] hover:bg-white'}`}>
                                        {s}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                            <div className="flex items-center gap-3 mb-6">
                                <div className="w-6 h-6 bg-[#1d4ed8] text-white rounded-full flex items-center justify-center text-[10px] font-black shadow-sm">2</div>
                                <h4 className="text-[11px] font-black text-[#8696a0] uppercase tracking-widest">Review & Dispatch</h4>
                            </div>

                            {/* Message Preview */}
                            <div className="mb-6 space-y-3">
                                <label className="text-[9px] font-black text-[#8696a0] uppercase tracking-widest flex items-center gap-2 ml-1">
                                    <Eye size={12} className="text-[#1d4ed8]" /> Message Preview
                                </label>
                                <div className="bg-[#f0f2f5] border border-[#e9edef] rounded-2xl p-4 relative group hover:bg-white hover:border-[#93c5fd] transition-all cursor-default">
                                    <div className="flex flex-col gap-2">
                                        <div className="flex items-center gap-2 mb-1">
                                            <div className="w-5 h-5 bg-[#dbeafe] rounded-md flex items-center justify-center">
                                                <MessageSquare size={10} className="text-[#1d4ed8]" />
                                            </div>
                                            <span className="text-[8px] font-black text-[#1e40af] uppercase tracking-widest">WhatsApp Draft</span>
                                        </div>
                                        <p className="text-[10px] text-[#3b4a54] font-medium italic leading-relaxed">
                                            "{getPreviewMessage()}"
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <button onClick={handleSend} disabled={isSending} className="w-full p-4 rounded-2xl bg-white border-2 border-[#1d4ed8] text-[#1e40af] flex items-center gap-4 transition-all hover:bg-[#dbeafe] shadow-sm">
                                    <div className="w-8 h-8 bg-[#1d4ed8] text-white rounded-xl flex items-center justify-center shrink-0 shadow-sm"><MessageSquare size={16} /></div>
                                    <div className="text-left">
                                        <p className="text-[11px] font-black uppercase tracking-widest">WhatsApp Messenger</p>
                                        <p className="text-[9px] text-[#8696a0] font-bold uppercase mt-0.5">High Engagement (85%)</p>
                                    </div>
                                </button>
                                <button className="w-full p-4 rounded-2xl bg-[#f0f2f5] border border-[#e9edef] text-[#8696a0] flex items-center gap-4 opacity-50 cursor-not-allowed">
                                    <div className="w-8 h-8 bg-[#e9edef] text-[#8696a0] rounded-xl flex items-center justify-center shrink-0"><Mail size={16} /></div>
                                    <div className="text-left">
                                        <p className="text-[11px] font-black uppercase tracking-widest">Email Intelligence</p>
                                        <p className="text-[9px] text-[#8696a0] font-bold uppercase mt-0.5">Standard Protocol</p>
                                    </div>
                                </button>
                            </div>
                            <button onClick={() => setStep(1)} className="mt-8 text-[9px] font-black text-[#8696a0] uppercase tracking-[0.2em] hover:text-[#1e40af] transition-colors">← Back to Services</button>
                        </div>
                    )}
                </div>
                {isSending && (
                    <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] flex items-center justify-center z-50">
                        <div className="bg-white p-6 rounded-[2rem] shadow-2xl flex flex-col items-center gap-4 border border-[#e9edef]">
                            <Loader2 className="animate-spin text-[#1d4ed8]" size={32} />
                            <p className="text-[10px] font-black text-[#8696a0] uppercase tracking-widest">Broadcasting Request...</p>
                        </div>
                    </div>
                )}
            </motion.div>
        </div>
    );
};

export default RequestReviewModal;

