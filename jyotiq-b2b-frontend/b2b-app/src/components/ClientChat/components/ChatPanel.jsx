import React, { useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Loader2, ChevronDown, ChevronLeft, Users, CheckCircle2, MoreVertical, User, Star,
    MessageSquare, Send, Search,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import chatService from '../../../services/chatService';
import MessageBubble from './chat/MessageBubble';
import ChatInput from './chat/ChatInput';
import { resolveContactCountryCode, resolveLocalContactNumber, formatCampaignMemberMobile } from '../../../constants/countryCodes';
import { getSessionWindow, parseSessionWindowState, getUserId as getChatbotClientId } from '../../../services/chatbotService';
import { getUserIdFromToken } from '../../../services/marketingService';
import {
    parseWhatsappTemplatePayload,
    parseInteractiveMessageTemplate,
    resolveSentTemplateHeaderUrl,
} from '../../../utils/whatsappConversationMessage';
import { resolveMessageDeliveryStatus } from '../../../utils/whatsappMessageStatus';
import {
    resolveMessageStatusUpdate,
} from '../../../utils/whatsappWebSocketEvent';
import { normalizeClientNumberValue } from '../../../services/userAssignmentService';
import { CHAT_SCROLL_BOTTOM_THRESHOLD } from '../constants';
import { resolveWhatsappContactRef, lookupAssignment } from '../utils/contactHelpers';
import { avatarColor } from '../utils/displayHelpers';
import ChatOpeningLoader from './ChatOpeningLoader';
import { useLanguage } from '../../../i18n';

// ── Chat Panel ────────────────────────────────────────────────────────────────
const ChatPanel = ({ initialContact, contactPool = [], onToggleInfo, isInfoOpen, onBack, showBackButton = false, teamMembers, assignments, onAssign, isAssigning, onDeployTemplate, socketRefreshRef, messageStatusUpdateRef, phoneNumberId, sendCustomMessageRef, onSessionInactiveChange }) => {
    const { t } = useLanguage();
    const [activeChat, setActiveChat] = useState(null);
    const [messages, setMessages] = useState([]);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [messagePageIndex, setMessagePageIndex] = useState(1);
    const [hasMoreMessages, setHasMoreMessages] = useState(true);
    // Task #64: in-conversation keyword search
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState(null);
    const [searching, setSearching] = useState(false);
    const [highlightMsgId, setHighlightMsgId] = useState(null);
    // Task #67: chat transfer modal
    const [transferOpen, setTransferOpen] = useState(false);
    const [transferTo, setTransferTo] = useState('');
    const [transferNote, setTransferNote] = useState('');
    const [transferBusy, setTransferBusy] = useState(false);
    const [transferDone, setTransferDone] = useState(false);
    const [transferHistory, setTransferHistory] = useState(null);

    const openTransfer = () => {
        setTransferOpen(true);
        setTransferDone(false);
        setTransferTo('');
        setTransferNote('');
        const contact = activeChat?.mobile || activeChat?.contact_number || activeChat?.clientNumber || '';
        setTransferHistory(null);
        chatService.getTransferHistory(contact).then((r) => {
            const list = r?.data || [];
            setTransferHistory(Array.isArray(list) ? list : []);
        }).catch(() => setTransferHistory([]));
    };

    const doTransfer = async () => {
        const contact = activeChat?.mobile || activeChat?.contact_number || activeChat?.clientNumber || '';
        if (!contact || !transferTo) return;
        setTransferBusy(true);
        try {
            const res = await chatService.transferChat({
                contact,
                contactName: activeChat?.name || activeChat?.contact_name || '',
                fromUser: assignments?.[contact] || null,
                toUser: transferTo,
                note: transferNote.trim() || null,
            });
            if (res?.responseCode === '00') {
                setTransferDone(true);
                openTransfer(); // refresh history
            }
        } catch (e) { console.warn('transfer failed:', e); }
        setTransferBusy(false);
    };

    const runSearch = async () => {
        const q = searchQuery.trim();
        const contact = activeChat?.mobile || activeChat?.contact_number || activeChat?.clientNumber || '';
        if (!q || !contact) return;
        setSearching(true);
        try {
            const res = await chatService.searchConversation(contact, q, 50);
            const list = res?.data || res?.response || [];
            setSearchResults(Array.isArray(list) ? list : []);
        } catch (e) { console.warn('chat search failed:', e); setSearchResults([]); }
        setSearching(false);
    };

    const jumpToMessage = (r) => {
        const id = r?.messageId;
        if (!id) return;
        const el = document.getElementById(`msg-${id}`);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setHighlightMsgId(id);
            setTimeout(() => setHighlightMsgId(null), 1600);
        }
    };

    const highlightMatch = (text) => {
        const s = String(text ?? '');
        const q = searchQuery.trim();
        if (!q) return s;
        const idx = s.toLowerCase().indexOf(q.toLowerCase());
        if (idx < 0) return s;
        return (<>{s.slice(0, idx)}<mark className="bg-amber-200 rounded px-0.5">{s.slice(idx, idx + q.length)}</mark>{s.slice(idx + q.length)}</>);
    };
    const scrollContainerRef = useRef(null);
    const messagesListRef = useRef(null);
    const previousScrollHeightRef = useRef(0);
    const assignDropdownRef = useRef(null);
    const statusDropdownRef = useRef(null);
    const contactPoolRef = useRef(contactPool);
    const selectedContactKeyRef = useRef(null);
    const isPinnedToBottomRef = useRef(true);
    const needsInitialScrollRef = useRef(false);
    const hideUntilPositionedRef = useRef(false);
    const prevMessageCountRef = useRef(0);
    const navigate = useNavigate();
    const [chatViewportReady, setChatViewportReady] = useState(true);
    const [sessionWindowActive, setSessionWindowActive] = useState(true);
    const [sessionWindowLoading, setSessionWindowLoading] = useState(false);

    contactPoolRef.current = contactPool;

    const scrollToBottom = useCallback((behavior = 'instant') => {
        const el = scrollContainerRef.current;
        if (!el) return;
        if (behavior === 'smooth') {
            el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
        } else {
            el.scrollTop = el.scrollHeight;
        }
    }, []);

    const resolveContactFromPool = useCallback((contact) => {
        const memberId = contact?.user_id || contact?.id;
        const fullContact = contactPoolRef.current.find(
            (c) => memberId != null && String(c.id ?? c.member_id) === String(memberId),
        );
        const source = fullContact || contact;
        return {
            id: memberId || source.contact_number || source.mobile_no,
            name: source.name || source.contact_name || contact.name,
            mobile: source.contact_number ?? source.mobile ?? source.mobile_no ?? '',
            contact_number: source.contact_number ?? source.mobile ?? source.mobile_no ?? '',
            country_code: resolveContactCountryCode(source),
            email: source.email || source.contact_email || contact.email || '',
            gender: source.gender ?? contact.gender,
        };
    }, []);

    const fetchSessionWindow = useCallback(async (chat) => {
        if (!chat || !phoneNumberId) {
            setSessionWindowActive(true);
            setSessionWindowLoading(false);
            return;
        }

        const contactNumber = formatCampaignMemberMobile(chat) || resolveLocalContactNumber(chat);
        const countryCode = resolveContactCountryCode(chat);
        const clientId = getUserIdFromToken() || getChatbotClientId();

        if (!clientId || !contactNumber) {
            setSessionWindowActive(true);
            setSessionWindowLoading(false);
            return;
        }

        setSessionWindowLoading(true);
        try {
            const res = await getSessionWindow({
                phone_number_id: phoneNumberId,
                client_id: clientId,
                contact_number: contactNumber,
                country_code: countryCode,
            });
            const sessionState = parseSessionWindowState(res);
            setSessionWindowActive(sessionState.active !== false);
        } catch (err) {
            console.error('[ClientChat] session-window check failed', err);
            setSessionWindowActive(true);
        } finally {
            setSessionWindowLoading(false);
        }
    }, [phoneNumberId]);

    useEffect(() => {
        if (!activeChat) {
            setSessionWindowActive(true);
            setSessionWindowLoading(false);
            return;
        }
        fetchSessionWindow(activeChat);
    }, [activeChat?.id, activeChat?.mobile, activeChat?.contact_number, phoneNumberId, fetchSessionWindow]);

    const isSessionInactive = Boolean(activeChat) && !sessionWindowLoading && sessionWindowActive === false;

    useEffect(() => {
        onSessionInactiveChange?.(isSessionInactive);
    }, [isSessionInactive, onSessionInactiveChange]);

    const initialContactKey = initialContact
        ? String(initialContact.user_id ?? initialContact.id ?? '')
        : null;

    useEffect(() => {
        if (!initialContact || !initialContactKey) {
            selectedContactKeyRef.current = null;
            setActiveChat(null);
            setMessages([]);
            setChatViewportReady(true);
            return;
        }

        if (selectedContactKeyRef.current === initialContactKey) return;

        selectedContactKeyRef.current = initialContactKey;
        const normalized = resolveContactFromPool(initialContact);
        setActiveChat(normalized);
        setMessages([]);
        setMessagePageIndex(1);
        setHasMoreMessages(true);
        isPinnedToBottomRef.current = true;
        needsInitialScrollRef.current = true;
        hideUntilPositionedRef.current = true;
        prevMessageCountRef.current = 0;
        setChatViewportReady(false);
        loadMessages(resolveWhatsappContactRef(normalized, contactPoolRef.current), 1);
    }, [initialContactKey]);

    const normalizeMessage = (msg) => {
        const decodeHtml = (text) =>
            typeof text === 'string' ? text.replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d))) : text;

        const rawContent = msg?.content || msg?.message || msg?.text || msg?.msg || msg?.last_conversation || msg?.body || '';
        const messageType = msg?.message_type || msg?.media_type || msg?.type || 'text';

        const interactiveParsed = parseInteractiveMessageTemplate(msg);
        if (interactiveParsed) {
            const fromMe =
                String(msg?.sender) === '1' ||
                msg?.fromMe === true ||
                msg?.direction === 'outbound' ||
                msg?.is_sent === true;

            return {
                ...msg,
                id: msg?.id || msg?.message_id || Math.random(),
                type: 'template',
                content: decodeHtml(interactiveParsed.bodyText),
                footer: decodeHtml(interactiveParsed.footerText),
                url: interactiveParsed.headerUrl,
                headerFormat: interactiveParsed.headerFormat,
                buttons: interactiveParsed.buttons,
                templateName: interactiveParsed.templateName,
                fromMe,
                timestamp: msg?.datetime || msg?.timestamp || msg?.created_at || new Date().toISOString(),
                status: resolveMessageDeliveryStatus(msg),
            };
        }

        const isTemplatePayload =
            messageType === 'template' ||
            (typeof rawContent === 'object' && rawContent !== null && Array.isArray(rawContent.components));

        if (isTemplatePayload && typeof rawContent === 'object' && rawContent !== null) {
            const sentHeaderUrl = resolveSentTemplateHeaderUrl(msg);
            const parsed = parseWhatsappTemplatePayload(rawContent, sentHeaderUrl);
            if (parsed) {
                const fromMe =
                    String(msg?.sender) === '1' ||
                    msg?.fromMe === true ||
                    msg?.direction === 'outbound' ||
                    msg?.is_sent === true;

                return {
                    ...msg,
                    id: msg?.id || msg?.message_id || Math.random(),
                    type: 'template',
                    content: decodeHtml(parsed.bodyText),
                    footer: decodeHtml(parsed.footerText),
                    url: parsed.headerUrl,
                    headerFormat: parsed.headerFormat,
                    buttons: parsed.buttons,
                    templateName: parsed.templateName,
                    fromMe,
                    timestamp: msg?.datetime || msg?.timestamp || msg?.created_at || new Date().toISOString(),
                    status: resolveMessageDeliveryStatus(msg),
                };
            }
        }

        let content = rawContent;
        if (typeof rawContent === 'object' && rawContent !== null) {
            const bodyComp = rawContent.components?.find((c) => c.type === 'BODY');
            let bodyText = bodyComp?.text || rawContent.name || rawContent.text || '';
            if (bodyComp?.parameters) {
                bodyComp.parameters.forEach((param, idx) => {
                    bodyText = bodyText.replace(`{{${idx + 1}}}`, param.text || param.payload || '');
                });
            }
            content = decodeHtml(bodyText);
        } else {
            content = decodeHtml(rawContent);
        }

        const fromMe =
            String(msg?.sender) === '1' ||
            msg?.fromMe === true ||
            msg?.direction === 'outbound' ||
            msg?.is_sent === true;
        const type =
            msg?.message_type || msg?.media_type || msg?.type || (content?.startsWith?.('http') ? 'media' : 'text');

        return {
            ...msg,
            id: msg?.id || msg?.message_id || Math.random(),
            content,
            fromMe,
            url: msg?.url || (['image', 'video', 'media', 'audio', 'voice'].includes(type) ? content : null),
            timestamp: msg?.datetime || msg?.timestamp || msg?.created_at || new Date().toISOString(),
            type,
            status: resolveMessageDeliveryStatus(msg),
        };
    };

    const [chatStatuses, setChatStatuses] = useState({});
    const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
    const [isAssignDropdownOpen, setIsAssignDropdownOpen] = useState(false);

    const currentAssigned = useMemo(
        () => lookupAssignment(activeChat, assignments),
        [activeChat, assignments],
    );

    const statuses = [
        { id: 'Active',    labelKey: 'clientChat.statusActive',   color: 'text-[#1565c0]',  dot: 'bg-[#53bdeb]'  },
        { id: 'Follow-up', labelKey: 'clientChat.statusFollowUp', color: 'text-[#b45309]',  dot: 'bg-[#f59e0b]'  },
        { id: 'Closed',    labelKey: 'clientChat.statusClosed',   color: 'text-[#667781]',  dot: 'bg-[#8696a0]'  },
        { id: 'Blocked',   labelKey: 'clientChat.statusBlocked',  color: 'text-[#e53935]',  dot: 'bg-[#e53935]'  }
    ];

    const currentStatus = chatStatuses[activeChat?.id] || (activeChat?.mobile ? 'Active' : 'Closed');
    const currentStatusMeta = statuses.find(s => s.id === currentStatus);

    const updateStatus = (newStatus) => {
        setChatStatuses(prev => ({ ...prev, [activeChat.id]: newStatus }));
        setIsStatusDropdownOpen(false);
    };

    useEffect(() => {
        window.refreshActiveChat = () => {
            if (activeChat) {
                if (isPinnedToBottomRef.current) {
                    needsInitialScrollRef.current = true;
                }
                loadMessages(resolveWhatsappContactRef(activeChat, contactPoolRef.current), 1);
                fetchSessionWindow(activeChat);
            }
        };
        return () => { delete window.refreshActiveChat; };
    }, [activeChat, fetchSessionWindow]);

    const loadMessages = async (contactRef, page = 1) => {
        if (!contactRef) return;
        try {
            setLoadingMessages(true);
            if (scrollContainerRef.current && page > 1) {
                previousScrollHeightRef.current = scrollContainerRef.current.scrollHeight;
            }
            const data = await chatService.fetchMessages(contactRef, page);
            if (data?.success || data?.responseCode === '00' || Array.isArray(data?.messages)) {
                let raw = data?.messages || data?.data || [];
                const normalized = [...raw].reverse().map(normalizeMessage);
                setMessages(prev => page === 1 ? normalized : [...normalized, ...prev]);
                setHasMoreMessages(raw.length > 0);
                setMessagePageIndex(page);
                if (page > 1 && scrollContainerRef.current) {
                    requestAnimationFrame(() => {
                        const container = scrollContainerRef.current;
                        if (!container) return;
                        const newH = container.scrollHeight;
                        container.scrollTop = newH - previousScrollHeightRef.current;
                    });
                } else if (page === 1 && isPinnedToBottomRef.current && !hideUntilPositionedRef.current) {
                    needsInitialScrollRef.current = true;
                }
            }
        } catch (err) { console.error(err); } finally { setLoadingMessages(false); }
    };

    useLayoutEffect(() => {
        if (loadingMessages) return;

        if (messages.length === 0) {
            needsInitialScrollRef.current = false;
            hideUntilPositionedRef.current = false;
            prevMessageCountRef.current = 0;
            setChatViewportReady(true);
            return;
        }

        if (needsInitialScrollRef.current) {
            scrollToBottom('instant');
            needsInitialScrollRef.current = false;
            prevMessageCountRef.current = messages.length;

            if (hideUntilPositionedRef.current) {
                hideUntilPositionedRef.current = false;
                setChatViewportReady(true);
            }
            return;
        }

        const appended = messages.length > prevMessageCountRef.current;
        prevMessageCountRef.current = messages.length;

        if (appended && isPinnedToBottomRef.current && chatViewportReady) {
            scrollToBottom('instant');
        }
    }, [messages, loadingMessages, scrollToBottom, chatViewportReady]);

    const handleMessageScroll = (e) => {
        const { scrollTop, scrollHeight, clientHeight } = e.target;
        isPinnedToBottomRef.current =
            scrollHeight - scrollTop - clientHeight <= CHAT_SCROLL_BOTTOM_THRESHOLD;

        if (scrollTop === 0 && !loadingMessages && hasMoreMessages && activeChat) {
            loadMessages(resolveWhatsappContactRef(activeChat, contactPoolRef.current), messagePageIndex + 1);
        }
    };

    const onSendMessage = async (text) => {
        if (!activeChat || isSessionInactive) return false;
        const tempMsg = { id: Date.now(), content: text, type: 'text', fromMe: true, timestamp: new Date().toISOString(), status: 'sending' };
        isPinnedToBottomRef.current = true;
        setMessages(prev => [...prev, tempMsg]);
        try {
            await chatService.sendTextMessage(resolveWhatsappContactRef(activeChat, contactPoolRef.current), text);
            if (isPinnedToBottomRef.current) {
                needsInitialScrollRef.current = true;
            }
            loadMessages(resolveWhatsappContactRef(activeChat, contactPoolRef.current), 1);
            return true;
        } catch (err) {
            console.error(err);
            return false;
        }
    };

    if (sendCustomMessageRef) {
        sendCustomMessageRef.current = onSendMessage;
    }

    const refreshMessagesFromSocketRef = useRef(() => {});
    refreshMessagesFromSocketRef.current = () => {
        if (!activeChat) return;
        const contactRef = resolveWhatsappContactRef(activeChat, contactPoolRef.current);
        if (!contactRef) return;
        if (isPinnedToBottomRef.current) {
            needsInitialScrollRef.current = true;
        }
        loadMessages(contactRef, 1);
    };

    const applyMessageStatusUpdateRef = useRef(() => {});
    applyMessageStatusUpdateRef.current = (event) => {
        const update = resolveMessageStatusUpdate(event);
        if (!update || !activeChat) return;

        const activeRef = normalizeClientNumberValue(
            resolveWhatsappContactRef(activeChat, contactPoolRef.current),
        );
        const eventRef = normalizeClientNumberValue(update.recipientId);
        if (activeRef && eventRef && activeRef !== eventRef) {
            const samePhone =
                activeRef.length >= 10 &&
                eventRef.length >= 10 &&
                activeRef.slice(-10) === eventRef.slice(-10);
            if (!samePhone) return;
        }

        setMessages((prev) => {
            if (!update.messageId) return prev;

            let matched = false;
            const next = prev.map((msg) => {
                const ids = [msg.message_id, msg.messageId, msg.waMessageId, msg.id]
                    .filter((id) => id != null && id !== '')
                    .map(String);
                if (ids.includes(String(update.messageId))) {
                    matched = true;
                    return { ...msg, status: update.status, message_status: update.status };
                }
                return msg;
            });

            if (matched) return next;

            refreshMessagesFromSocketRef.current();
            return prev;
        });
    };

    if (socketRefreshRef) {
        socketRefreshRef.current = () => refreshMessagesFromSocketRef.current();
    }

    if (messageStatusUpdateRef) {
        messageStatusUpdateRef.current = (event) => applyMessageStatusUpdateRef.current(event);
    }

    const [isMenuOpen, setIsMenuOpen] = useState(false);
    
    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (isAssignDropdownOpen && assignDropdownRef.current && !assignDropdownRef.current.contains(event.target)) {
                setIsAssignDropdownOpen(false);
            }
            if (isStatusDropdownOpen && statusDropdownRef.current && !statusDropdownRef.current.contains(event.target)) {
                setIsStatusDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutsideClick);
        document.addEventListener('touchstart', handleOutsideClick);
        return () => {
            document.removeEventListener('mousedown', handleOutsideClick);
            document.removeEventListener('touchstart', handleOutsideClick);
        };
    }, [isAssignDropdownOpen, isStatusDropdownOpen]);

    return (
        <div className="cc-panel">
            {activeChat ? (
                <>
                    <div className="cc-panel__header">
                        <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-3 min-w-0 flex-1">
                            {showBackButton && typeof onBack === 'function' && (
                                <button
                                    type="button"
                                    onClick={onBack}
                                    className="lg:hidden flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#54656f] hover:bg-[#e9edef] hover:text-[#111b21] transition-colors"
                                    aria-label={t('clientChat.backToContacts')}
                                    title={t('clientChat.backToContacts')}
                                >
                                    <ChevronLeft size={22} strokeWidth={2.25} />
                                </button>
                            )}
                            <div
                                className="flex items-center gap-2 sm:gap-3 cursor-pointer hover:opacity-80 transition-opacity min-w-0"
                                onClick={onToggleInfo}
                                title={t('clientChat.viewProfile')}
                            >
                                <div className={`w-9 h-9 lg:w-10 lg:h-10 rounded-full flex items-center justify-center font-bold text-[11px] border border-[#e9edef] shadow-sm shrink-0 ${avatarColor(activeChat.id)}`}>
                                    {activeChat.name?.charAt(0)}
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 sm:gap-2">
                                        <h3 className="text-[14px] font-medium text-[#111b21] leading-none tracking-tight truncate max-w-[9rem] sm:max-w-[12rem] lg:max-w-none">{activeChat.name}</h3>
                                        <ChevronDown size={11} className="text-[#8696a0] shrink-0" />
                                    </div>
                                </div>
                            </div>

                            {typeof onDeployTemplate === 'function' && (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onDeployTemplate();
                                    }}
                                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#1d4ed8] bg-[#eff6ff] border border-[#dbeafe] hover:bg-[#dbeafe] hover:border-[#93c5fd] hover:text-[#1e40af] transition-colors"
                                    aria-label={t('clientChat.deployTemplate')}
                                    title={t('clientChat.deployTemplate')}
                                >
                                    <Send size={14} strokeWidth={2.25} />
                                </button>
                            )}

                            <div ref={assignDropdownRef} className="relative ml-0.5 pl-2 sm:ml-1 sm:pl-3 border-l border-[#e9edef] shrink-0">
                                <button
                                    type="button"
                                    disabled={isAssigning || !activeChat}
                                    onClick={(e) => { e.stopPropagation(); setIsAssignDropdownOpen(!isAssignDropdownOpen); }}
                                    className={`flex items-center gap-1.5 px-2 lg:px-2.5 py-1.5 rounded-xl border transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
                                        isAssignDropdownOpen
                                            ? 'bg-[#eff6ff] border-[#93c5fd] text-[#1e40af] shadow-[0_0_0_3px_rgba(147,197,253,0.25)]'
                                            : currentAssigned
                                                ? 'bg-[#dbeafe] border-[#93c5fd] text-[#1e40af] shadow-sm'
                                                : 'bg-white border-[#e9edef] text-[#667781] hover:bg-[#f7f8fa] hover:border-[#dbeafe]'
                                    }`}
                                    title={t('clientChat.assignMember')}
                                >
                                    {isAssigning ? (
                                        <Loader2 size={12} className="animate-spin" />
                                    ) : (
                                        <Users size={12} strokeWidth={2.5} />
                                    )}
                                    <span className="text-[10px] font-semibold tracking-wide hidden sm:inline">
                                        {isAssigning ? t('clientChat.saving') : currentAssigned ? currentAssigned.name.split(' ')[0] : t('clientChat.assign')}
                                    </span>
                                    <ChevronDown
                                        size={11}
                                        className={`hidden sm:block transition-transform duration-200 ${isAssignDropdownOpen ? 'rotate-180 text-[#1d4ed8]' : 'text-[#8696a0]'}`}
                                    />
                                </button>

                                <AnimatePresence>
                                    {isAssignDropdownOpen && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 8, scale: 0.98 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 8, scale: 0.98 }}
                                            transition={{ duration: 0.16, ease: 'easeOut' }}
                                            className="absolute top-full left-0 mt-2 w-[272px] bg-white rounded-2xl shadow-[0_16px_40px_-12px_rgba(29,78,216,0.18)] border border-[#e9edef] z-[60] overflow-hidden"
                                        >
                                            <div className="px-3.5 py-3 bg-gradient-to-r from-[#f7f8fa] via-white to-[#eff6ff] border-b border-[#e9edef]">
                                                <div className="flex items-center justify-between gap-3">
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <div className="w-8 h-8 rounded-xl bg-[#1d4ed8] text-white flex items-center justify-center shadow-sm shrink-0">
                                                            <Users size={14} strokeWidth={2.2} />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="text-[12px] font-semibold text-[#111b21] leading-tight">{t('clientChat.assignConversation')}</p>
                                                            <p className="text-[10px] text-[#667781] leading-tight mt-0.5">{t('clientChat.chooseTeamMember')}</p>
                                                        </div>
                                                    </div>
                                                    <span className="shrink-0 text-[9px] font-bold px-2 py-1 rounded-full bg-white border border-[#dbeafe] text-[#1e40af]">
                                                        {teamMembers.length}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="p-2 max-h-[280px] overflow-y-auto custom-scrollbar">
                                                {teamMembers.length === 0 ? (
                                                    <div className="flex flex-col items-center justify-center gap-2 px-4 py-8 text-center">
                                                        <div className="w-10 h-10 rounded-2xl bg-[#f0f2f5] text-[#8696a0] flex items-center justify-center">
                                                            <Users size={18} strokeWidth={1.8} />
                                                        </div>
                                                        <p className="text-[11px] font-semibold text-[#3b4a54]">{t('clientChat.noTeamMembers')}</p>
                                                        <p className="text-[10px] text-[#8696a0]">{t('clientChat.noTeamMembersHint')}</p>
                                                    </div>
                                                ) : (
                                                    <div className="space-y-1">
                                                        {teamMembers.map((member) => {
                                                            const isSelected = currentAssigned?.id === member.id;
                                                            return (
                                                                <button
                                                                    key={member.id}
                                                                    type="button"
                                                                    disabled={isAssigning}
                                                                    onClick={async () => {
                                                                        await onAssign(activeChat, member);
                                                                        setIsAssignDropdownOpen(false);
                                                                    }}
                                                                    className={`w-full flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all disabled:opacity-50 ${
                                                                        isSelected
                                                                            ? 'border-[#93c5fd] bg-[#eff6ff] shadow-[inset_0_0_0_1px_rgba(147,197,253,0.35)]'
                                                                            : 'border-transparent hover:border-[#dbeafe] hover:bg-[#f7f8fa]'
                                                                    }`}
                                                                >
                                                                    {member.avatar ? (
                                                                        <img
                                                                            src={member.avatar}
                                                                            alt=""
                                                                            className="w-9 h-9 rounded-xl border border-[#e9edef] bg-[#f0f2f5] object-cover shrink-0"
                                                                        />
                                                                    ) : (
                                                                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-[10px] font-bold shrink-0 ${
                                                                            isSelected ? 'bg-[#1d4ed8] text-white' : 'bg-[#dbeafe] text-[#1e40af]'
                                                                        }`}>
                                                                            {member.name.charAt(0)}
                                                                        </div>
                                                                    )}
                                                                    <div className="min-w-0 flex-1">
                                                                        <p className={`text-[12px] font-semibold truncate leading-tight ${
                                                                            isSelected ? 'text-[#1e40af]' : 'text-[#111b21]'
                                                                        }`}>
                                                                            {member.name}
                                                                        </p>
                                                                        <p className="text-[10px] text-[#667781] mt-0.5">
                                                                            {isSelected ? t('clientChat.currentlyAssigned') : t('clientChat.availableAgent')}
                                                                        </p>
                                                                    </div>
                                                                    {isSelected && (
                                                                        <CheckCircle2 size={15} className="shrink-0 text-[#1d4ed8]" strokeWidth={2.5} />
                                                                    )}
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                            <div ref={statusDropdownRef} className="relative">
                                <div 
                                    onClick={() => setIsStatusDropdownOpen(!isStatusDropdownOpen)}
                                    className="flex items-center gap-1.5 px-2.5 py-1.5 border border-[#e9edef] rounded-lg hover:bg-white cursor-pointer transition-all shrink-0 bg-white/70"
                                >
                                    <span className={`text-[9px] font-bold uppercase tracking-wider ${currentStatusMeta?.color || 'text-[#1e40af]'}`}>{currentStatusMeta ? t(currentStatusMeta.labelKey) : currentStatus}</span>
                                    <ChevronDown size={11} className="text-[#667781] transition-transform duration-200" style={{ transform: isStatusDropdownOpen ? 'rotate(180deg)' : 'none' }} />
                                </div>
                                <AnimatePresence>
                                    {isStatusDropdownOpen && (
                                        <motion.div 
                                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                            className="absolute top-full right-0 mt-2 w-36 bg-white rounded-xl shadow-2xl border border-[#e9edef] p-1 z-50 overflow-hidden"
                                        >
                                            {statuses.map(s => (
                                                <button
                                                    key={s.id}
                                                    onClick={() => updateStatus(s.id)}
                                                    className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-[#f0f2f5] rounded-lg transition-all text-left group"
                                                >
                                                    <div className={`w-1.5 h-1.5 rounded-full ${s.dot}`}></div>
                                                    <span className={`text-[10px] font-bold uppercase tracking-widest ${s.color} group-hover:translate-x-1 transition-transform`}>{t(s.labelKey)}</span>
                                                </button>
                                            ))}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                            {/* Task #64: in-chat search toggle */}
                            {activeChat && (
                                <button
                                    type="button"
                                    onClick={() => { setSearchOpen((v) => !v); setSearchQuery(''); setSearchResults([]); }}
                                    className={`p-2 rounded-lg transition-all shrink-0 ${searchOpen ? 'bg-[#e9edef] text-[#111b21]' : 'text-[#667781] hover:text-[#3b4a54] hover:bg-white'}`}
                                    title={t('clientChat.searchMessages')}
                                >
                                    <Search size={14} strokeWidth={2} />
                                </button>
                            )}
                            {/* Task #67: transfer chat */}
                            {activeChat && (
                                <button
                                    type="button"
                                    onClick={openTransfer}
                                    className="p-2 rounded-lg transition-all shrink-0 text-[#667781] hover:text-[#3b4a54] hover:bg-white"
                                    title={t('clientChat.transferChat')}
                                >
                                    <Users size={14} strokeWidth={2} />
                                </button>
                            )}
                            <div className="relative">
                                <button
                                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                                    className={`p-2 rounded-lg transition-all shrink-0 ${isMenuOpen ? 'bg-[#e9edef] text-[#111b21]' : 'text-[#667781] hover:text-[#3b4a54] hover:bg-white'}`}
                                >
                                    <MoreVertical size={14} strokeWidth={2}/>
                                </button>
                                <AnimatePresence>
                                    {isMenuOpen && (
                                        <>
                                            <div className="fixed inset-0 z-30" onClick={() => setIsMenuOpen(false)} />
                                            <motion.div 
                                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                                className="absolute top-full right-0 mt-2 w-48 bg-white rounded-2xl shadow-2xl border border-[#e9edef] p-1.5 z-40 overflow-hidden"
                                            >
                                                <button
                                                    onClick={() => { onToggleInfo(); setIsMenuOpen(false); }}
                                                    className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-[#f0f2f5] rounded-xl transition-all text-left group"
                                                >
                                                    <User size={14} className="text-[#8696a0] group-hover:text-[#1d4ed8]" />
                                                    <span className="text-[11px] font-bold text-[#3b4a54]">{t('clientChat.clientProfile')}</span>
                                                </button>
                                                <button
                                                    onClick={() => { window.dispatchEvent(new CustomEvent('OPEN_REQUEST_REVIEW')); setIsMenuOpen(false); }}
                                                    className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-[#f0f2f5] rounded-xl transition-all text-left group"
                                                >
                                                    <Star size={14} className="text-[#8696a0] group-hover:text-[#1d4ed8]" />
                                                    <span className="text-[11px] font-bold text-[#3b4a54]">{t('clientChat.requestReview')}</span>
                                                </button>
                                            </motion.div>
                                        </>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>
                    </div>

                    {searchOpen && activeChat && (
                        <div className="shrink-0 border-b border-[#e9edef] bg-[#f0f2f5] px-3 py-2">
                            <div className="flex items-center gap-2">
                                <input
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onKeyDown={(e) => { if (e.key === 'Enter') runSearch(); }}
                                    placeholder={t('clientChat.searchMessages')}
                                    className="flex-1 rounded-lg border border-[#e9edef] bg-white px-3 py-1.5 text-[11px] text-[#111b21] focus:outline-none focus:ring-1 focus:ring-[#1d4ed8]/40"
                                />
                                <button type="button" onClick={runSearch} disabled={searching} className="rounded-lg bg-[#1d4ed8] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1e40af] disabled:opacity-50">
                                    {searching ? '...' : t('clientChat.searchMessages')}
                                </button>
                            </div>
                            {searchResults && searchResults.length > 0 && (
                                <div className="mt-2 max-h-48 overflow-y-auto rounded-lg border border-[#e9edef] bg-white divide-y divide-[#e9edef]">
                                    {searchResults.map((r) => (
                                        <button key={r.messageId} type="button" onClick={() => jumpToMessage(r)} className="w-full px-3 py-2 text-left hover:bg-[#f0f2f5] transition-colors">
                                            <p className="text-[11px] text-[#111b21] leading-snug line-clamp-2">{highlightMatch(r.content)}</p>
                                            <p className="text-[9px] text-[#8696a0] mt-0.5">{r.direction === 'out' ? '→' : '←'} {r.createdAt ? new Date(r.createdAt).toLocaleString() : ''}</p>
                                        </button>
                                    ))}
                                </div>
                            )}
                            {searchResults && searchResults.length === 0 && !searching && (
                                <p className="mt-1.5 text-[10px] text-[#8696a0] text-center">{t('clientChat.searchNoResults')}</p>
                            )}
                        </div>
                    )}
                    <div ref={scrollContainerRef} className="cc-panel__messages custom-scrollbar" onScroll={handleMessageScroll}>

                        <AnimatePresence>
                            {!chatViewportReady && (
                                <motion.div
                                    key="chat-opening-loader"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.22, ease: 'easeOut' }}
                                    className="absolute inset-0 z-10 flex items-center justify-center bg-[#f0f2f5] pointer-events-none"
                                    aria-busy="true"
                                    aria-label={t('clientChat.loadingConversation')}
                                >
                                    <ChatOpeningLoader />
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {messages.length === 0 && !loadingMessages ? (
                            <div className="flex min-h-[12rem] items-center justify-center py-8 text-center">
                                <div className="w-full max-w-md p-8 bg-white rounded-3xl border border-[#dfe5eb] shadow-[0_10px_25px_-18px_rgba(15,23,42,0.4)]">
                                    <div className="w-14 h-14 bg-[#eef4ff] rounded-2xl border border-[#bfdbfe] flex items-center justify-center mx-auto mb-4">
                                        <MessageSquare size={28} className="text-[#1d4ed8]" />
                                    </div>
                                    <p className="text-[15px] font-semibold text-[#111b21]">{t('clientChat.noMessagesYet')}</p>
                                    <p className="text-[12px] text-[#667781] mt-2 leading-relaxed">
                                        {t('clientChat.noMessagesHint')}
                                    </p>
                                </div>
                            </div>
                        ) : messages.length > 0 ? (
                            <div
                                ref={messagesListRef}
                                className={`space-y-1 transition-opacity duration-200 ease-out ${
                                    chatViewportReady ? 'opacity-100' : 'opacity-0 invisible pointer-events-none'
                                }`}
                                aria-hidden={!chatViewportReady}
                            >
                                {loadingMessages && messagePageIndex > 1 && (
                                    <div className="text-center py-2">
                                        <span className="text-[9px] text-[#8696a0] font-bold uppercase tracking-widest animate-pulse">{t('clientChat.syncingArchives')}</span>
                                    </div>
                                )}
                                {messages.map((msg, idx) => (
                                    <div key={msg.id || idx} id={msg.id ? `msg-${msg.id}` : undefined}
                                         className={highlightMsgId === msg.id ? 'ring-2 ring-amber-300 rounded-xl transition-shadow' : 'transition-shadow'}>
                                        <MessageBubble message={msg} fromMe={msg.fromMe} />
                                    </div>
                                ))}
                            </div>
                        ) : null}
                    </div>

                    <div className="cc-panel__composer">
                        <ChatInput
                            onSendMessage={onSendMessage}
                            onSendMedia={() => {}}
                            onDeployTemplate={onDeployTemplate}
                            isSessionInactive={isSessionInactive}
                            isSessionChecking={sessionWindowLoading}
                        />
                    </div>
                </>
            ) : (
                <div className="cc-panel__empty">
                    <motion.div 
                        initial={{ scale: 0.95, opacity: 0 }} 
                        animate={{ scale: 1, opacity: 1 }}
                        className="relative flex h-full w-full max-h-full flex-col items-center justify-center overflow-hidden px-8"
                    >
                        <div className="absolute inset-0 pointer-events-none">
                            <div className="absolute left-[14%] top-[24%] w-44 h-44 rounded-full bg-[#dbeafe]/55 blur-3xl" />
                            <div className="absolute right-[16%] bottom-[20%] w-56 h-56 rounded-full bg-[#bfdbfe]/45 blur-3xl" />
                        </div>

                        <div className="relative z-10 flex flex-col items-center">
                            <div className="w-20 h-20 bg-[#eff6ff] rounded-3xl flex items-center justify-center text-[#1e40af] mb-6 shadow-[0_10px_24px_-16px_rgba(30,64,175,0.45)] border border-[#bfdbfe]">
                                <MessageSquare size={34} strokeWidth={2.4} />
                            </div>
                            <h2 className="text-[24px] font-semibold text-[#111b21] mb-2 tracking-tight">{t('clientChat.emptySelectClientTitle')}</h2>
                            <p className="text-[13px] text-[#667781] font-medium max-w-[360px] mb-6 leading-relaxed text-center">
                                {t('clientChat.emptySelectClientHint')}
                            </p>
                            <div className="flex flex-wrap items-center justify-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => navigate('/dashboard/campaign/create')}
                                    className="inline-flex items-center justify-center h-9 px-4 rounded-xl bg-[#1d4ed8] text-white hover:bg-[#1e40af] text-[12px] font-semibold transition-colors shadow-sm"
                                >
                                    Start Campaign
                                </button>
                                <button
                                    type="button"
                                    onClick={() => navigate('/dashboard/allcontacts')}
                                    className="inline-flex items-center justify-center h-9 px-4 rounded-xl bg-white border border-[#dbe4e7] text-[#111b21] hover:bg-[#f0f2f5] text-[12px] font-semibold transition-colors"
                                >
                                    Import Contacts
                                </button>
                                <button
                                    type="button"
                                    onClick={() => navigate('/dashboard/get-new-contacts')}
                                    className="inline-flex items-center justify-center h-9 px-4 rounded-xl bg-white border border-[#dbe4e7] text-[#111b21] hover:bg-[#f0f2f5] text-[12px] font-semibold transition-colors"
                                >
                                    Find New Leads
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}

            {/* Task #67: transfer modal — member picker + note + history */}
            {transferOpen && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-[#111b21]/45" onClick={() => setTransferOpen(false)} />
                    <div className="relative z-10 w-full max-w-sm rounded-2xl bg-white p-4 shadow-2xl">
                        <h3 className="text-[13px] font-bold text-[#111b21] mb-3">{t('clientChat.transferChat')}</h3>
                        <label className="text-[9px] font-bold uppercase tracking-widest text-[#667781] block mb-1">{t('clientChat.transferTo')}</label>
                        <select
                            value={transferTo}
                            onChange={(e) => setTransferTo(e.target.value)}
                            className="w-full mb-2 rounded-lg border border-[#e9edef] px-3 py-2 text-[11px] text-[#111b21] focus:outline-none focus:ring-1 focus:ring-[#1d4ed8]/40"
                        >
                            <option value="">—</option>
                            {(teamMembers || []).map((m) => (
                                <option key={m.id} value={m.id}>{m.name || m.fullName || m.email || m.id}</option>
                            ))}
                        </select>
                        <input
                            value={transferNote}
                            onChange={(e) => setTransferNote(e.target.value)}
                            placeholder={t('clientChat.transferNotePh')}
                            maxLength={200}
                            className="w-full mb-3 rounded-lg border border-[#e9edef] px-3 py-2 text-[11px] text-[#111b21] focus:outline-none focus:ring-1 focus:ring-[#1d4ed8]/40"
                        />
                        <div className="flex gap-2 mb-3">
                            <button
                                type="button"
                                onClick={doTransfer}
                                disabled={transferBusy || !transferTo}
                                className="flex-1 rounded-lg bg-[#1d4ed8] py-2 text-[11px] font-semibold text-white transition-colors hover:bg-[#1e40af] disabled:opacity-50"
                            >
                                {transferBusy ? '...' : (transferDone ? t('clientChat.transferDone') : t('clientChat.transferBtn'))}
                            </button>
                            <button
                                type="button"
                                onClick={() => setTransferOpen(false)}
                                className="flex-1 rounded-lg border border-[#e9edef] py-2 text-[11px] font-semibold text-[#667781] transition-colors hover:bg-[#f0f2f5]"
                            >
                                {t('clientChat.confirmCancel')}
                            </button>
                        </div>
                        {transferHistory && (
                            <div>
                                <p className="text-[9px] font-bold uppercase tracking-widest text-[#667781] mb-1">{t('clientChat.transferHistory')}</p>
                                {transferHistory.length === 0 ? (
                                    <p className="text-[10px] text-[#8696a0]">{t('clientChat.noTransfersYet')}</p>
                                ) : (
                                    <div className="max-h-32 overflow-y-auto divide-y divide-[#e9edef]">
                                        {transferHistory.map((h) => (
                                            <div key={h.id} className="py-1.5 text-[10px] text-[#3b4a54]">
                                                <span className="font-semibold">{h.from_user || '—'} → {h.to_user}</span>
                                                {h.note && <span className="text-[#8696a0]"> · {h.note}</span>}
                                                <p className="text-[9px] text-[#8696a0]">{h.created_at ? new Date(h.created_at).toLocaleString() : ''}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ChatPanel;

