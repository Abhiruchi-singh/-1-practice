import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
    MoreHorizontal, Calendar as CalendarIcon, Video, CheckCircle2,
    Clock, ChevronRight, CreditCard, Loader2, Copy, Share2, Check,
    X, ExternalLink, Link2, MapPin, Banknote, Users, Phone, Mail,
    Search, ChevronDown, User, Star, MessageSquare, Filter, Plus,
    MoreVertical, Circle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import bookingService from '../../services/bookingService';
import chatService from '../../services/chatService';
import MessageBubble from './Chat/MessageBubble';
import ChatInput from './Chat/ChatInput';


// ── API ───────────────────────────────────────────────────────────────────────
const fetchAstrologerUsers = async (astrologerId = 167) => {
    const res = await fetch('https://app.astroraag.com/api/astrologer/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ astrologer_id: astrologerId }),
    });
    if (!res.ok) throw new Error('Failed to fetch users');
    return res.json();
};


// ── Helpers ───────────────────────────────────────────────────────────────────
const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const initials = (name) => name ? name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() : '?';
const avatarColors = ['bg-indigo-100 text-indigo-600', 'bg-teal-100 text-teal-600', 'bg-orange-100 text-orange-600', 'bg-pink-100 text-pink-600', 'bg-purple-100 text-purple-600'];
const avatarColor = (id) => avatarColors[id % avatarColors.length];
const formatTime = (timestamp) => {
    if (!timestamp) return '';
    try {
        const date = new Date(timestamp);
        return isNaN(date.getTime()) ? '' : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch { return ''; }
};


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

    const handleShare = async () => {
        if (navigator.share) {
            try { await navigator.share({ title: `Meeting link for ${clientName}`, url: meetLink }); } catch { }
        } else handleCopy();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md relative overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                <button onClick={onClose} className="absolute top-4 right-4 z-10 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all"><X size={18} /></button>
                <div className="bg-gradient-to-br from-emerald-50 to-teal-50 px-8 pt-10 pb-8 text-center border-b border-emerald-100">
                    <div className="w-16 h-16 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-emerald-200">
                        <CheckCircle2 size={32} className="text-white" strokeWidth={2.5} />
                    </div>
                    <h3 className="text-xl font-extrabold text-slate-900 mb-1">Meeting Link Ready!</h3>
                    <p className="text-sm text-slate-500">Session link for <span className="font-bold text-slate-700">{clientName}</span></p>
                </div>
                <div className="px-8 py-6">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Meeting Link</p>
                    <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0"><Video size={16} /></div>
                        <a href={meetLink} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-indigo-600 hover:text-indigo-800 truncate flex-1">{meetLink}</a>
                        <a href={meetLink} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-slate-700 shrink-0"><ExternalLink size={15} /></a>
                    </div>
                    <div className="grid grid-cols-2 gap-3 mt-4">
                        <button onClick={handleCopy} className={`flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all ${copied ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
                            {copied ? <><Check size={16} strokeWidth={3} /> Copied!</> : <><Copy size={16} /> Copy Link</>}
                        </button>
                        <button onClick={handleShare} className="flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all">
                            <Share2 size={16} /> Share
                        </button>
                    </div>
                    <div className="border-t border-slate-100 mt-6 pt-5">
                        <button onClick={onClose} className="w-full py-3 rounded-xl font-bold text-sm text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-all">Done</button>
                    </div>
                </div>
            </div>
        </div>
    );
};


// ── User Detail Drawer ────────────────────────────────────────────────────────
const UserDrawer = ({ user, bookings, isOpen, onClose }) => {
    if (!isOpen || !user) return null;
    const userBookings = bookings.filter(b => b.user_id === user.user_id);

    return (
        <div className="fixed inset-0 z-50 flex justify-end" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
            <div className="relative w-full max-w-md bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-300 overflow-y-auto">
                <div className="p-6 border-b border-slate-100 flex items-center justify-between shrink-0">
                    <h3 className="font-extrabold text-slate-900 text-base">Client Profile</h3>
                    <button onClick={onClose} className="p-2 rounded-full text-slate-400 hover:bg-slate-100 transition-all"><X size={18} /></button>
                </div>
                <div className="px-6 py-5 flex items-center gap-4 border-b border-slate-50">
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-lg font-extrabold shrink-0 ${avatarColor(user.user_id)}`}>
                        {initials(user.name)}
                    </div>
                    <div>
                        <h4 className="font-extrabold text-slate-900 text-base">{user.name}</h4>
                        <p className="text-xs text-slate-400 mt-0.5">{user.gender} · ID #{user.user_id}</p>
                    </div>
                </div>
                <div className="px-6 py-4 space-y-3 border-b border-slate-50">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Contact</p>
                    {[
                        { icon: Mail, value: user.email },
                        { icon: Phone, value: `${user.country_code} ${user.mobile_no}` },
                        { icon: MapPin, value: user.birth_place },
                    ].map(({ icon: Icon, value }, i) => (
                        <div key={i} className="flex items-center gap-3 text-sm text-slate-600">
                            <div className="w-7 h-7 rounded-lg bg-slate-50 flex items-center justify-center shrink-0">
                                <Icon size={13} className="text-slate-400" />
                            </div>
                            <span className="text-xs font-medium truncate">{value}</span>
                        </div>
                    ))}
                </div>
                <div className="px-6 py-4 border-b border-slate-50">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">Birth Details</p>
                    <div className="grid grid-cols-2 gap-2">
                        {[
                            { label: 'Date', value: formatDate(user.birth_date) },
                            { label: 'Time', value: user.birth_time?.slice(0, 5) || '—' },
                        ].map(({ label, value }) => (
                            <div key={label} className="bg-slate-50 rounded-xl px-3 py-2.5">
                                <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wide mb-0.5">{label}</p>
                                <p className="text-xs font-bold text-slate-800">{value}</p>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="px-6 py-4 flex-1">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">
                        Booking History ({userBookings.length})
                    </p>
                    {userBookings.length === 0 ? (
                        <div className="bg-slate-50 rounded-2xl p-6 text-center">
                            <CalendarIcon size={24} className="mx-auto mb-2 text-slate-300" />
                            <p className="text-xs text-slate-400 font-medium">No bookings found</p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {userBookings.map((b) => (
                                <div key={b.booking_id} className="bg-slate-50 rounded-xl p-3 flex items-center justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="text-xs font-bold text-slate-800 truncate">{b.service_name}</p>
                                        <p className="text-[10px] text-slate-400 mt-0.5">{b.scheduled_date} · {b.scheduled_time || 'TBD'}</p>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <p className="text-xs font-extrabold text-slate-800">₹{parseFloat(b.price).toLocaleString('en-IN')}</p>
                                        <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase ${b.is_completed === 'completed' ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'}`}>
                                            {b.is_completed}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};


// ── Chat Panel ────────────────────────────────────────────────────────────────
// ── Chat Panel (single-contact conversation only) ─────────────────────────
const ChatPanel = ({ initialContact, onClose }) => {
    const [activeChat, setActiveChat] = useState(null);
    const [messages, setMessages] = useState([]);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [messagePageIndex, setMessagePageIndex] = useState(1);
    const [hasMoreMessages, setHasMoreMessages] = useState(true);
    const messagesEndRef = useRef(null);
    const scrollContainerRef = useRef(null);
    const previousScrollHeightRef = useRef(0);

    // Auto-load when a contact is passed in
    useEffect(() => {
        if (initialContact) {
            const normalized = {
                id: initialContact.user_id || initialContact.mobile_no,
                name: initialContact.name,
                mobile: initialContact.mobile_no,
                email: initialContact.email,
                gender: initialContact.gender,
            };
            setActiveChat(normalized);
            setMessages([]);
            setMessagePageIndex(1);
            setHasMoreMessages(true);
            loadMessages(normalized.mobile || normalized.id, 1, true);
        }
    }, [initialContact]);

    const normalizeMessage = (msg) => {
        let rawContent = msg?.content || msg?.message || msg?.text || msg?.msg || msg?.last_conversation || msg?.body || '';
        let content = rawContent;
        let buttons = [];

        const decodeHtml = (text) =>
            typeof text === 'string' ? text.replace(/&#(\d+);/g, (_, d) => String.fromCharCode(d)) : text;

        if (typeof rawContent === 'object' && rawContent !== null) {
            const bodyComp = rawContent.components?.find(c => c.type === 'BODY');
            let bodyText = bodyComp?.text || rawContent.name || rawContent.text || '';
            if (bodyComp?.parameters) {
                bodyComp.parameters.forEach((param, idx) => {
                    bodyText = bodyText.replace(`{{${idx + 1}}}`, param.text || param.payload || '');
                });
            }
            content = decodeHtml(bodyText);
            const buttonComp = rawContent.components?.find(c => c.type === 'BUTTONS');
            if (buttonComp?.buttons) buttons = buttonComp.buttons.map(b => b.text || b.url || 'Action');
            const headerComp = rawContent.components?.find(c => c.type === 'HEADER');
            if (headerComp?.format === 'IMAGE' || headerComp?.format === 'VIDEO') {
                const param = headerComp.parameters?.[0];
                msg.url = param?.image?.link || param?.video?.link || param?.file?.link || '';
            }
        } else {
            content = decodeHtml(rawContent);
        }

        const fromMe = String(msg?.sender) === '1' || msg?.fromMe === true || msg?.direction === 'outbound' || msg?.is_sent === true;
        const type = msg?.message_type || msg?.media_type || msg?.type || (content?.startsWith('http') ? 'media' : 'text');

        return {
            ...msg,
            id: msg?.id || msg?.message_id || Math.random(),
            content, fromMe, buttons,
            url: msg?.url || (type === 'image' || type === 'video' || type === 'media' ? content : null),
            timestamp: msg?.datetime || msg?.timestamp || msg?.created_at || new Date().toISOString(),
            type,
            status: msg?.status || 'delivered',
        };
    };

    const loadMessages = async (contactId, page = 1, scrollToBottomAfter = false) => {
        try {
            setLoadingMessages(true);
            if (scrollContainerRef.current && page > 1) {
                previousScrollHeightRef.current = scrollContainerRef.current.scrollHeight;
            }
            const data = await chatService.fetchMessages(contactId, page);
            const success = data?.success === true || data?.responseCode === '00' || Array.isArray(data?.messages) || Array.isArray(data?.data);
            if (success) {
                let raw = data?.messages || data?.data || data?.response?.data || [];
                if (!Array.isArray(raw) && typeof raw === 'object') raw = raw.messages || raw.data || [];
                const normalized = [...raw].reverse().map(normalizeMessage);
                setMessages(prev => page === 1 ? normalized : [...normalized, ...prev]);
                setHasMoreMessages(normalized.length > 0);
                setMessagePageIndex(page);
                if (page > 1 && scrollContainerRef.current) {
                    setTimeout(() => {
                        const newH = scrollContainerRef.current.scrollHeight;
                        scrollContainerRef.current.scrollTop = newH - previousScrollHeightRef.current;
                    }, 0);
                } else if (scrollToBottomAfter) {
                    scrollToBottom();
                }
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoadingMessages(false);
        }
    };

    const scrollToBottom = () => {
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    };

    const onSendMessage = async (text) => {
        if (!activeChat) return;
        const tempMsg = {
            id: Date.now(), content: text, type: 'text',
            fromMe: true, timestamp: new Date().toISOString(), status: 'sending',
        };
        setMessages(prev => [...prev, tempMsg]);
        scrollToBottom();
        try {
            await chatService.sendTextMessage(activeChat.id, text);
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="flex flex-col h-full bg-white overflow-hidden">

            {/* Chat Header */}
            {activeChat ? (
                <div className="h-[52px] px-4 bg-white border-b border-slate-100 flex items-center gap-3 shrink-0">
                    <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 font-black text-xs border border-indigo-100 shrink-0">
                        {activeChat.name?.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                        <h3 className="text-[13px] font-black text-slate-900 leading-tight truncate">{activeChat.name}</h3>
                        <p className="text-[10px] text-slate-400">{activeChat.mobile}</p>
                    </div>
                    <div className="flex items-center gap-1">
                        <button className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all">
                            <Phone size={14} strokeWidth={2.5} />
                        </button>
                        <button className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all">
                            <Video size={15} strokeWidth={2.5} />
                        </button>
                    </div>
                </div>
            ) : (
                <div className="h-[52px] px-4 bg-white border-b border-slate-100 flex items-center shrink-0">
                    <p className="text-xs text-slate-400 font-medium">Select a client to start chatting</p>
                </div>
            )}

            {/* Messages */}
            <div
                ref={scrollContainerRef}
                onScroll={(e) => {
                    if (e.target.scrollTop === 0 && !loadingMessages && hasMoreMessages && activeChat)
                        loadMessages(activeChat.mobile || activeChat.id, messagePageIndex + 1);
                }}
                className="flex-1 overflow-y-auto p-4 flex flex-col"
            >
                {!activeChat ? (
                    <div className="flex-1 flex items-center justify-center">
                        <div className="text-center p-8 bg-slate-50 rounded-2xl border border-slate-100">
                            <MessageSquare size={28} className="mx-auto mb-3 text-slate-300" />
                            <p className="text-xs font-bold text-slate-400">No conversation selected</p>
                            <p className="text-[11px] text-slate-300 mt-1">Click the chat icon on a client card</p>
                        </div>
                    </div>
                ) : loadingMessages && messagePageIndex === 1 ? (
                    <div className="flex-1 flex items-center justify-center">
                        <Loader2 className="animate-spin text-indigo-500" size={24} />
                    </div>
                ) : messages.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center">
                        <div className="text-center p-8 bg-slate-50 rounded-2xl border border-slate-100">
                            <MessageSquare size={28} className="mx-auto mb-3 text-slate-300" />
                            <p className="text-xs font-bold text-slate-400">No messages yet</p>
                            <p className="text-[11px] text-slate-300 mt-1">Send a message to start the conversation</p>
                        </div>
                    </div>
                ) : (
                    <>
                        {loadingMessages && messagePageIndex > 1 && (
                            <div className="py-2 text-center">
                                <span className="text-[10px] text-slate-400 animate-pulse">Loading older messages...</span>
                            </div>
                        )}
                        <AnimatePresence initial={false}>
                            {messages.map((msg, index) => (
                                <motion.div
                                    key={msg.id || index}
                                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    transition={{ duration: 0.15 }}
                                >
                                    <MessageBubble message={msg} fromMe={msg.fromMe} />
                                </motion.div>
                            ))}
                        </AnimatePresence>
                        <div ref={messagesEndRef} />
                    </>
                )}
            </div>

            {/* Input */}
            {activeChat && <ChatInput onSendMessage={onSendMessage} onSendMedia={() => {}} />}
        </div>
    );
};


// ── User Card ─────────────────────────────────────────────────────────────────
const UserCard = ({ user, bookings, onViewProfile, onOpenChat }) => {
    const userBookings = bookings.filter(b => b.user_id === user.user_id);
    const completed = userBookings.filter(b => b.is_completed === 'completed').length;
    const totalSpend = userBookings.reduce((s, b) => s + (parseFloat(b.price) || 0), 0);

    return (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all p-5">
            <div className="flex items-start gap-3 mb-4">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-extrabold text-sm shrink-0 ${avatarColor(user.user_id)}`}>
                    {initials(user.name)}
                </div>
                <div className="flex-1 min-w-0">
                    <h4 className="font-extrabold text-slate-900 text-sm truncate">{user.name}</h4>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">{user.email}</p>
                </div>
                <span className={`text-[9px] font-black px-2 py-1 rounded-full uppercase tracking-wide shrink-0 ${user.gender === 'Female' ? 'bg-pink-50 text-pink-500' : 'bg-blue-50 text-blue-500'}`}>
                    {user.gender}
                </span>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-4">
                {[
                    { label: 'Sessions', value: userBookings.length },
                    { label: 'Completed', value: completed },
                    { label: 'Spent', value: totalSpend > 0 ? `₹${totalSpend.toLocaleString('en-IN')}` : '—' },
                ].map(({ label, value }) => (
                    <div key={label} className="bg-slate-50 rounded-xl px-2 py-2 text-center">
                        <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wide mb-0.5">{label}</p>
                        <p className="text-xs font-extrabold text-slate-800">{value}</p>
                    </div>
                ))}
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mb-3 truncate">
                <MapPin size={11} className="shrink-0" />
                <span className="truncate">{user.birth_place}</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mb-4">
                <Phone size={11} className="shrink-0" />
                <span>{user.country_code} {user.mobile_no}</span>
            </div>

            {/* ── Action buttons row ── */}
            <div className="flex gap-2">
                <button
                    onClick={() => onViewProfile(user)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold bg-slate-50 text-slate-600 border border-slate-100 hover:border-indigo-200 hover:text-indigo-600 hover:bg-indigo-50 transition-all"
                >
                    View Profile <ChevronRight size={13} />
                </button>
                {/* ── Chat button ── */}
                <button
                    onClick={() => onOpenChat(user)}
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-600 border border-indigo-100 hover:bg-indigo-600 hover:text-white transition-all"
                    title="Open Chat"
                >
                    <MessageSquare size={13} strokeWidth={2.5} />
                </button>
            </div>
        </div>
    );
};


// ── Booking Card ──────────────────────────────────────────────────────────────
const BookingCard = ({ booking, onMeetingLink, onMarkComplete, onDetails }) => {
    const isIncomplete = booking.paid_status === null && !booking.donation;
    const isPending = booking.is_completed === 'pending' && !isIncomplete;

    const statusConfig = isIncomplete
        ? { label: 'Incomplete', bg: 'bg-red-50', text: 'text-red-500', dot: 'bg-red-400', bar: 'bg-red-400' }
        : isPending
        ? { label: 'Pending', bg: 'bg-blue-50', text: 'text-blue-600', dot: 'bg-blue-500', bar: 'bg-blue-500' }
        : { label: 'Completed', bg: 'bg-emerald-50', text: 'text-emerald-600', dot: 'bg-emerald-500', bar: 'bg-emerald-500' };

    return (
        <div className="relative bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all duration-200">
            <div className={`h-1 w-full rounded-t-2xl ${statusConfig.bar}`} />
            <div className={`absolute top-4 right-4 flex items-center gap-1.5 text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider z-10 ${statusConfig.bg} ${statusConfig.text} shadow-sm`}>
                <span className={`w-1.5 h-1.5 rounded-full ${statusConfig.dot}`} />
                {statusConfig.label}
            </div>
            <div className="p-5">
                <div className="flex items-center gap-3 mb-4 pr-24">
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 border border-slate-200 flex items-center justify-center text-slate-600 font-extrabold text-base shrink-0">
                        {booking.name ? booking.name.charAt(0).toUpperCase() : '?'}
                    </div>
                    <div className="min-w-0">
                        <p className="text-sm font-extrabold text-slate-900 leading-tight truncate">{booking.name}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5 truncate">{booking.booking_user_email}</p>
                    </div>
                    <button className="ml-auto p-1.5 text-slate-300 hover:text-slate-600 transition-colors rounded-lg hover:bg-slate-50 shrink-0">
                        <MoreHorizontal size={16} />
                    </button>
                </div>

                <div className="mb-4">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-lg">
                        <Video size={12} strokeWidth={2.5} />{booking.service_name}
                    </span>
                </div>

                <div className="grid grid-cols-2 gap-2 mb-4">
                    {[
                        { icon: CalendarIcon, label: 'Date', value: booking.scheduled_date },
                        { icon: Clock, label: 'Time', value: booking.scheduled_time || 'TBD' },
                        { icon: Clock, label: 'Duration', value: `${booking.duration} min` },
                        { icon: Banknote, label: 'Amount', value: `₹${parseFloat(booking.price).toLocaleString('en-IN')}` },
                    ].map(({ icon: Icon, label, value }) => (
                        <div key={label} className="flex items-center gap-2 bg-slate-50 rounded-xl px-3 py-2">
                            <Icon size={13} className="text-slate-400 shrink-0" />
                            <div>
                                <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide leading-none mb-0.5">{label}</p>
                                <p className="text-[12px] font-bold text-slate-800 leading-tight">{value}</p>
                            </div>
                        </div>
                    ))}
                </div>

                {booking.birth_city && (
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-medium mb-4 flex-wrap">
                        <MapPin size={11} className="shrink-0" />
                        <span>{booking.birth_city}, {booking.birth_country}</span>
                        <span className="text-slate-300">·</span>
                        <span>{booking.birth_date}</span>
                        {booking.birth_time && <><span className="text-slate-300">·</span><span>{booking.birth_time}</span></>}
                    </div>
                )}

                <div className="border-t border-slate-50 pt-4">
                    {isPending ? (
                        <div className="flex gap-2 flex-wrap">
                            <button onClick={() => booking.meet_link ? window.open(booking.meet_link, '_blank') : alert('Meeting link not available')}
                                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-bold bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-100 transition-all">
                                <Video size={12} strokeWidth={2.5} /> Start Session
                            </button>
                            <button onClick={() => onMeetingLink(booking)}
                                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-bold bg-indigo-50 text-indigo-600 border border-indigo-100 hover:bg-indigo-100 transition-all">
                                <Link2 size={12} strokeWidth={2.5} /> Meeting Link
                            </button>
                            <button onClick={() => onMarkComplete(booking)}
                                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-100 hover:bg-emerald-100 transition-all">
                                <CheckCircle2 size={12} strokeWidth={2.5} /> Complete
                            </button>
                        </div>
                    ) : (
                        <button onClick={() => onDetails(booking)}
                            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-[12px] font-bold bg-slate-50 text-slate-600 border border-slate-100 hover:border-indigo-200 hover:text-indigo-600 hover:bg-indigo-50 transition-all">
                            View Details <ChevronRight size={14} />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};


// ── Stat Card ─────────────────────────────────────────────────────────────────
const StatCard = ({ label, value, icon: Icon, bg, iconColor }) => (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-4">
        <div className={`w-11 h-11 rounded-xl ${bg} ${iconColor} flex items-center justify-center shrink-0`}>
            <Icon size={20} strokeWidth={2} />
        </div>
        <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">{label}</p>
            <p className="text-xl font-extrabold text-slate-900 leading-tight">{value}</p>
        </div>
    </div>
);


// ── Main Component ────────────────────────────────────────────────────────────
const CustomerManagement = () => {
    const navigate = useNavigate();

    const [bookingsData, setBookingsData] = useState(null);
    const [usersData, setUsersData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [activeTab, setActiveTab] = useState('customers');
    const [searchQuery, setSearchQuery] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [activeMeetLink, setActiveMeetLink] = useState('');
    const [activeClientName, setActiveClientName] = useState('');
    const [drawerUser, setDrawerUser] = useState(null);
    const [drawerOpen, setDrawerOpen] = useState(false);

    // ── Chat panel state ──
    const [chatOpen, setChatOpen] = useState(false);
    const [chatInitialContact, setChatInitialContact] = useState(null);

    useEffect(() => {
        const load = async () => {
            try {
                setLoading(true);
                const [bookingsRes, usersRes] = await Promise.all([
                    bookingService.fetchAppointments(),
                    fetchAstrologerUsers(167),
                ]);
                if (bookingsRes.status === 0) setBookingsData(bookingsRes.data);
                else setError(bookingsRes.message || 'Failed to fetch bookings');
                if (usersRes.status === 0) setUsersData(usersRes.data);
            } catch (err) {
                setError('Failed to load data');
                console.error(err);
            } finally { setLoading(false); }
        };
        load();
    }, []);

    const webBookings = useMemo(() => bookingsData?.bookings?.web_consultation_bookings || [], [bookingsData]);
    const users = useMemo(() => usersData?.users || [], [usersData]);

    const filteredUsers = useMemo(() =>
        users.filter(u =>
            u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
            u.mobile_no.includes(searchQuery)
        ), [users, searchQuery]);

    const filteredBookings = useMemo(() =>
        webBookings.filter(b =>
            b.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            b.service_name?.toLowerCase().includes(searchQuery.toLowerCase())
        ), [webBookings, searchQuery]);

    const totalRevenue = webBookings.reduce((s, b) => {
        if (b.paid_status === null && !b.donation) return s;
        return s + (parseFloat(b.price) || 0);
    }, 0);

    const stats = [
        { label: 'Total Clients', value: usersData?.total_users ?? '—', icon: Users, bg: 'bg-indigo-50', iconColor: 'text-indigo-600' },
        { label: 'Total Bookings', value: bookingsData?.summary?.total_bookings ?? '—', icon: CalendarIcon, bg: 'bg-blue-50', iconColor: 'text-blue-600' },
        { label: 'Completed Sessions', value: webBookings.filter(b => b.is_completed === 'completed').length, icon: CheckCircle2, bg: 'bg-emerald-50', iconColor: 'text-emerald-600' },
        { label: 'Total Revenue', value: `₹${totalRevenue.toLocaleString('en-IN')}`, icon: CreditCard, bg: 'bg-orange-50', iconColor: 'text-orange-600' },
    ];

    const handleMarkComplete = async (booking) => {
        try {
            const payload = {
                order_id: booking.topup_order_id, user_id: booking.user_id,
                service_type: 'consultancy', service_id: booking.service_id,
                astrologer_id: 167, status: 'done', mode: 'online', duration: 90,
            };
            const result = await bookingService.updateBookingStatus(payload);
            if (result.status === 0) alert('Session marked as completed!');
            else alert(result.message || 'Failed to update status');
        } catch { alert('Error updating status'); }
    };

    const handleCreateMeetingLink = (booking) => {
        setActiveMeetLink(booking.meet_link || '');
        setActiveClientName(booking.name || 'Client');
        setModalOpen(true);
    };

    const handleViewProfile = (user) => { setDrawerUser(user); setDrawerOpen(true); };

    // ── Open chat panel, optionally pre-targeting a user ──
    const handleOpenChat = (user = null) => {
        setChatInitialContact(user);
        setChatOpen(true);
    };

    return (
        // ── Two-column layout: left = content, right = chat panel ──
        <div className="flex h-full overflow-hidden">

            {/* Left: Main Content */}
            <div className={`flex-1 overflow-y-auto transition-all duration-300 ${chatOpen ? 'min-w-0' : 'w-full'}`}>
                <div className="p-5 lg:p-8 max-w-[1400px] mx-auto space-y-5 animate-in fade-in duration-500">

                    {/* Header */}
                    <div className="flex items-start justify-between">
                        <div>
                            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Customer Management</h1>
                            <p className="text-xs text-slate-500 mt-0.5">Manage your clients and consultation bookings</p>
                        </div>
                        <div className="flex items-center gap-3">
                            {loading && (
                                <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
                                    <Loader2 className="animate-spin" size={13} /> Loading...
                                </div>
                            )}
                            {/* ── Global Chat Button ── */}
                            <button
                                onClick={() => handleOpenChat(null)}
                                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                                    chatOpen
                                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                                        : 'bg-indigo-50 text-indigo-600 border border-indigo-100 hover:bg-indigo-600 hover:text-white'
                                }`}
                            >
                                <MessageSquare size={14} strokeWidth={2.5} />
                                {chatOpen ? 'Chat Open' : 'Open Chat'}
                            </button>
                        </div>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        {stats.map((s, i) => <StatCard key={i} {...s} />)}
                    </div>

                    {/* Tabs + Search */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center bg-slate-100 rounded-xl p-1 gap-1 w-fit">
                            {[
                                { key: 'customers', label: 'Clients', count: users.length },
                                { key: 'bookings', label: 'Bookings', count: webBookings.length },
                            ].map(({ key, label, count }) => (
                                <button
                                    key={key}
                                    onClick={() => setActiveTab(key)}
                                    className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                                        activeTab === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                                    }`}
                                >
                                    {label}
                                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-black ${activeTab === key ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-200 text-slate-500'}`}>
                                        {count}
                                    </span>
                                </button>
                            ))}
                        </div>
                        <div className="relative w-full sm:w-64">
                            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={activeTab === 'customers' ? 'Search clients…' : 'Search bookings…'}
                                className="w-full pl-8 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 transition-all"
                            />
                        </div>
                    </div>

                    {/* Content */}
                    {loading ? (
                        <div className="py-20 flex flex-col items-center gap-3 text-slate-400">
                            <Loader2 className="animate-spin text-blue-600" size={36} />
                            <p className="text-sm font-medium">Loading data...</p>
                        </div>
                    ) : error ? (
                        <div className="py-16 text-center bg-red-50 rounded-2xl border border-red-100 text-red-500 text-sm font-medium">{error}</div>
                    ) : activeTab === 'customers' ? (
                        filteredUsers.length === 0 ? (
                            <div className="py-20 text-center bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                                <Users size={36} className="mx-auto mb-3 text-slate-300" />
                                <p className="text-sm font-medium text-slate-400">
                                    {searchQuery ? 'No clients match your search.' : 'No clients found.'}
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                {filteredUsers.map((user) => (
                                    <UserCard
                                        key={user.user_id}
                                        user={user}
                                        bookings={webBookings}
                                        onViewProfile={handleViewProfile}
                                        onOpenChat={handleOpenChat}   // ← passed here
                                    />
                                ))}
                            </div>
                        )
                    ) : (
                        filteredBookings.length === 0 ? (
                            <div className="py-20 text-center bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                                <CalendarIcon size={36} className="mx-auto mb-3 text-slate-300" />
                                <p className="text-sm font-medium text-slate-400">
                                    {searchQuery ? 'No bookings match your search.' : 'No bookings found.'}
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                {filteredBookings.map((booking) => (
                                    <BookingCard
                                        key={booking.booking_id}
                                        booking={booking}
                                        onMeetingLink={handleCreateMeetingLink}
                                        onMarkComplete={handleMarkComplete}
                                        onDetails={(b) => navigate('/dashboard/details', { state: { booking: b } })}
                                    />
                                ))}
                            </div>
                        )
                    )}
                </div>
            </div>

            {/* Right: Chat Panel */}
            <AnimatePresence>
                {chatOpen && (
                    <motion.div
                        initial={{ width: 0, opacity: 0 }}
                        animate={{ width: 460, opacity: 1 }}
                        exit={{ width: 0, opacity: 0 }}
                        transition={{ type: 'spring', damping: 28, stiffness: 120 }}
                        className="bg-white border-l border-slate-200 flex flex-col overflow-hidden shrink-0 relative"
                        style={{ height: '100%' }}
                    >
                        {/* Panel Header with close */}
                        <div className="h-10 px-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between shrink-0">
                            <span className="text-[11px] font-black text-slate-500 uppercase tracking-widest">Chat</span>
                            <button
                                onClick={() => setChatOpen(false)}
                                className="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                            >
                                <X size={14} strokeWidth={3} />
                            </button>
                        </div>
                        <div className="flex-1 overflow-hidden">
                            <ChatPanel
                                initialContact={chatInitialContact}
                                onClose={() => setChatOpen(false)}
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Modals */}
            <MeetingLinkModal isOpen={modalOpen} onClose={() => setModalOpen(false)} meetLink={activeMeetLink} clientName={activeClientName} />
            <UserDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} user={drawerUser} bookings={webBookings} />
        </div>
    );
};

export default CustomerManagement;