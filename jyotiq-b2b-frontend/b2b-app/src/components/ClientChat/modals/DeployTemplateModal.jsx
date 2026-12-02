import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    X, Search, Loader2, ChevronRight, Eye, Send,
    ArrowLeft, FileText, Image as ImageIcon, UploadCloud,
    Globe, CheckCircle2, PlayCircle, ChevronDown, MessageSquare,
} from 'lucide-react';
import marketingService, { getUserIdFromToken } from '../../../services/marketingService';
import {
    fileToDataUrl,
    uploadB2bFileDataUrl,
    isB2bUploadSuccess,
    getB2bUploadMessage,
    getB2bUploadedUrl,
} from '../../../services/b2bUploadService';
import { formatCampaignMemberMobile } from '../../../constants/countryCodes';
import { useFeedbackPopup } from '../../shared/feedbackPopup';
import { useLanguage } from '../../../i18n';
import {
    parseTemplateComponents,
    getTemplateBodyDisplayText,
    getTemplateBodyVariables,
    getTemplateHeaderTextVariables,
    getTemplateButtonUrlVariables,
    buildExecuteTemplateParams,
    fillBodyPreviewText,
} from '../../../utils/whatsappTemplateVariables';

const VIDEO_MAX_BYTES = 16 * 1024 * 1024;
const MEDIA_HEADER_FORMATS = ['IMAGE', 'VIDEO', 'DOCUMENT'];

const humanizeLabel = (raw) => {
    if (raw === null || raw === undefined) return '';
    const s = String(raw).trim();
    if (!s) return '';
    return s
        .split(/[_\s]+/g)
        .filter(Boolean)
        .map((token) => token.charAt(0).toUpperCase() + token.slice(1).toLowerCase())
        .join(' ');
};

const isMp4VideoFile = (file) => {
    if (!file) return false;
    const name = String(file.name || '').toLowerCase().trim();
    if (!name.endsWith('.mp4') || name.length < 5) return false;
    const mime = String(file.type || '').toLowerCase();
    if (!mime) return true;
    return mime === 'video/mp4' || mime.startsWith('video/mp4;');
};

const isVideoDataUrl = (dataUrl) => /^data:video\/mp4(?:;|$)/i.test(String(dataUrl || ''));

const getTemplateSummary = (tpl) => {
    const components = parseTemplateComponents(tpl);
    const header = components.find((c) => c.type === 'HEADER');
    const footer = components.find((c) => c.type === 'FOOTER');
    const buttonsComp = components.find((c) => c.type === 'BUTTONS');
    const buttons = buttonsComp?.buttons || components.filter((c) => c.type === 'BUTTON');

    return {
        bodyText: getTemplateBodyDisplayText(tpl),
        footerText: footer?.text || '',
        headerFormat: header?.format || null,
        headerText: header?.text || '',
        buttons,
    };
};

const highlightPlaceholders = (text) => {
    if (!text) return null;
    const parts = text.split(/(\{\{\d+\}\}|\{\{[a-zA-Z_][a-zA-Z0-9_]*\}\})/g);
    return parts.map((part, index) => {
        if (/^\{\{(\d+|[a-zA-Z_][a-zA-Z0-9_]*)\}\}$/.test(part)) {
            return (
                <span key={index} className="rounded bg-[#eff6ff] px-1 text-[#1e40af] font-medium">
                    {part}
                </span>
            );
        }
        return <React.Fragment key={index}>{part}</React.Fragment>;
    });
};

const initTemplateParams = (template, user) => {
    const components = parseTemplateComponents(template);
    const headerComponent = components.find((c) => c.type === 'HEADER');
    const bodyVars = getTemplateBodyVariables(template);
    const headerTextVars = getTemplateHeaderTextVariables(template);
    const buttonUrlVars = getTemplateButtonUrlVariables(template);
    const isMediaHeader = headerComponent && MEDIA_HEADER_FORMATS.includes(headerComponent.format);

    const bodyParams = Array(bodyVars.count).fill('');
    if (bodyParams.length > 0 && user?.name) bodyParams[0] = user.name;

    const headerParams = isMediaHeader
        ? ['']
        : Array(headerTextVars.count).fill('').map((_, i) => (i === 0 && user?.name ? user.name : ''));

    const buttonParams = buttonUrlVars.slots.map((slot) => slot.exampleSuffix || '');

    return { bodyParams, headerParams, buttonParams };
};

const getTemplateValidationState = (template, headerParams, bodyParams, buttonParams, contactNo, t) => {
    const issues = [];
    const fieldErrors = {
        media: false,
        header: {},
        body: {},
        button: {},
    };

    if (!contactNo) {
        issues.push(t('clientChat.templatePhoneRequired'));
    }

    if (!template) {
        return { canSend: false, issues, fieldErrors };
    }

    const built = buildExecuteTemplateParams(template, headerParams, bodyParams, buttonParams);

    if (built.requiresMediaHeader && built.headerParams.length === 0) {
        fieldErrors.media = true;
        issues.push(t('clientChat.templateMediaRequired'));
    }

    if (built.headerTextVarCount > 0) {
        let headerIssueAdded = false;
        built.headerParams.forEach((value, index) => {
            if (!value) {
                fieldErrors.header[index] = true;
                if (!headerIssueAdded) {
                    issues.push(
                        t('clientChat.templateHeaderFieldRequired').replace('{index}', String(index + 1)),
                    );
                    headerIssueAdded = true;
                }
            }
        });
    }

    if (built.bodyVarCount > 0) {
        let bodyIssueAdded = false;
        built.bodyParams.forEach((value, index) => {
            if (!value) {
                fieldErrors.body[index] = true;
                if (!bodyIssueAdded) {
                    issues.push(
                        t('clientChat.templateBodyFieldRequired').replace('{index}', String(index + 1)),
                    );
                    bodyIssueAdded = true;
                }
            }
        });
    }

    if (built.requiresButtonUrlParams) {
        built.buttonParams.forEach((value, index) => {
            if (!value) {
                fieldErrors.button[index] = true;
            }
        });
        if (Object.keys(fieldErrors.button).length > 0) {
            issues.push(t('clientChat.templateButtonFieldRequired'));
        }
    }

    return {
        canSend: issues.length === 0,
        issues,
        fieldErrors,
    };
};

const validateTemplateSend = (template, headerParams, bodyParams, buttonParams, contactNo, t) => {
    const state = getTemplateValidationState(template, headerParams, bodyParams, buttonParams, contactNo, t);
    return state.canSend ? null : state.issues[0] || null;
};

const DeployTemplateModal = ({
    isOpen,
    onClose,
    user,
    isSessionInactive = false,
    onSendCustomMessage,
}) => {
    const { t } = useLanguage();
    const popup = useFeedbackPopup();
    const [templates, setTemplates] = useState([]);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState('');
    const [selectedTemplate, setSelectedTemplate] = useState(null);
    const [isSending, setIsSending] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [customExpanded, setCustomExpanded] = useState(false);
    const [customMessage, setCustomMessage] = useState('');
    const [isSendingCustom, setIsSendingCustom] = useState(false);

    const [step, setStep] = useState(1);
    const [headerParams, setHeaderParams] = useState([]);
    const [bodyParams, setBodyParams] = useState([]);
    const [buttonParams, setButtonParams] = useState([]);

    const resetForm = useCallback(() => {
        setSearch('');
        setSelectedTemplate(null);
        setStep(1);
        setHeaderParams([]);
        setBodyParams([]);
        setButtonParams([]);
        setCustomExpanded(false);
        setCustomMessage('');
        setIsSendingCustom(false);
    }, []);

    useEffect(() => {
        if (isOpen) {
            const fetchData = async () => {
                try {
                    setLoading(true);
                    const tempRes = await marketingService.getTemplates();
                    const list = tempRes?.response?.data || tempRes?.data || [];
                    setTemplates(list.filter((tpl) => tpl.status === 'APPROVED'));
                } catch (err) {
                    console.error('Failed to fetch template data', err);
                } finally {
                    setLoading(false);
                }
            };
            fetchData();
        } else {
            resetForm();
        }
    }, [isOpen, resetForm]);

    const handleSelectTemplate = (tpl) => {
        setSelectedTemplate(tpl);
        const params = initTemplateParams(tpl, user);
        setHeaderParams(params.headerParams);
        setBodyParams(params.bodyParams);
        setButtonParams(params.buttonParams);
        setCustomExpanded(false);
        setStep(2);
    };

    const handleSendCustomMessage = async () => {
        const text = customMessage.trim();
        if (!text || isSessionInactive || isSendingCustom || typeof onSendCustomMessage !== 'function') {
            return;
        }
        setIsSendingCustom(true);
        try {
            const sent = await onSendCustomMessage(text);
            if (sent === false) {
                popup.error(t('clientChat.customMessageSendFailed'));
                return;
            }
            setCustomMessage('');
            onClose();
        } catch (err) {
            console.error('Failed to send custom message', err);
            popup.error(t('clientChat.customMessageSendFailed'));
        } finally {
            setIsSendingCustom(false);
        }
    };

    const handleCustomKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendCustomMessage();
        }
    };

    const handleMediaUpload = async (event, format) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const headerFormat = String(format || '').toUpperCase();
        if (!MEDIA_HEADER_FORMATS.includes(headerFormat)) return;

        if (headerFormat === 'VIDEO') {
            if (!isMp4VideoFile(file)) {
                popup.error(t('clientChat.templateUploadVideoMp4'));
                if (event.target) event.target.value = '';
                return;
            }
            if (file.size > VIDEO_MAX_BYTES) {
                popup.error(t('clientChat.templateUploadVideoSize'));
                if (event.target) event.target.value = '';
                return;
            }
        }

        setIsUploading(true);
        try {
            const fileDataUrl = await fileToDataUrl(file);

            if (headerFormat === 'VIDEO' && !isVideoDataUrl(fileDataUrl)) {
                popup.error(t('clientChat.templateUploadVideoMp4'));
                return;
            }

            const fileType = headerFormat === 'DOCUMENT' ? 'pdf' : headerFormat === 'VIDEO' ? 'video' : 'image';
            const result = await uploadB2bFileDataUrl(fileDataUrl, fileType);

            if (!isB2bUploadSuccess(result)) {
                popup.error(getB2bUploadMessage(result.data) || t('clientChat.templateUploadFailed'));
                return;
            }

            const uploadedUrl = getB2bUploadedUrl(result.data);
            if (!uploadedUrl) {
                popup.error(t('clientChat.templateUploadFailed'));
                return;
            }

            setHeaderParams([uploadedUrl]);
        } catch (error) {
            console.error('Upload error:', error);
            popup.error(error?.message || t('clientChat.templateUploadFailed'));
        } finally {
            setIsUploading(false);
            if (event.target) event.target.value = '';
        }
    };

    const handleDeploy = async () => {
        if (!selectedTemplate || !user) return;

        const contactNo = formatCampaignMemberMobile(user);
        const validationError = validateTemplateSend(
            selectedTemplate,
            headerParams,
            bodyParams,
            buttonParams,
            contactNo,
            t,
        );

        if (validationError) {
            popup.error(validationError);
            return;
        }

        try {
            setIsSending(true);

            const {
                headerParams: finalHeaderParams,
                bodyParams: finalBodyParams,
                buttonParams: finalButtonParams,
            } = buildExecuteTemplateParams(
                selectedTemplate,
                headerParams,
                bodyParams,
                buttonParams,
            );

            const payload = {
                userid: getUserIdFromToken(),
                templateName: selectedTemplate.name,
                languageCode: selectedTemplate.language || 'en',
                messaging_product: 'whatsapp',
                contacts: [contactNo],
                headerParams: finalHeaderParams,
                bodyParams: finalBodyParams,
                buttonParams: finalButtonParams,
                footerParams: [],
                templateId: selectedTemplate.id || selectedTemplate.templateId,
                channel: 'Whatsapp',
            };

            const res = await marketingService.testCampaign(payload);

            if (res.responseCode === '00' || res.status === 'success') {
                popup.success(t('clientChat.templateSentSuccess'));
                resetForm();
                onClose();
                if (window.refreshActiveChat) window.refreshActiveChat();
            } else {
                popup.error(res.responseMessage || t('clientChat.templateSendFailed'));
            }
        } catch (err) {
            console.error('Template send failed', err);
            popup.error(t('clientChat.templateSendFailed'));
        } finally {
            setIsSending(false);
        }
    };

    const filtered = useMemo(
        () => templates.filter((tpl) => {
            const query = search.toLowerCase();
            if (!query) return true;
            const summary = getTemplateSummary(tpl);
            return (
                tpl.name?.toLowerCase().includes(query)
                || summary.bodyText.toLowerCase().includes(query)
            );
        }),
        [templates, search],
    );

    const templateMeta = useMemo(() => {
        if (!selectedTemplate) {
            return {
                components: [],
                header: null,
                bodyVars: { keys: [], usesNamed: false, examples: [], count: 0 },
                headerTextVars: { count: 0 },
                buttonUrlVars: { slots: [], count: 0 },
                isMediaHeader: false,
                hasHeaderVars: false,
            };
        }

        const components = parseTemplateComponents(selectedTemplate);
        const header = components.find((c) => c.type === 'HEADER');
        const bodyVars = getTemplateBodyVariables(selectedTemplate);
        const headerTextVars = getTemplateHeaderTextVariables(selectedTemplate);
        const buttonUrlVars = getTemplateButtonUrlVariables(selectedTemplate);
        const isMediaHeader = header && MEDIA_HEADER_FORMATS.includes(header.format);

        return {
            components,
            header,
            bodyVars,
            headerTextVars,
            buttonUrlVars,
            isMediaHeader,
            hasHeaderVars: headerTextVars.count > 0,
        };
    }, [selectedTemplate]);

    const contactNo = formatCampaignMemberMobile(user);
    const validationState = useMemo(
        () => getTemplateValidationState(
            selectedTemplate,
            headerParams,
            bodyParams,
            buttonParams,
            contactNo,
            t,
        ),
        [selectedTemplate, headerParams, bodyParams, buttonParams, contactNo, t],
    );

    if (!isOpen) return null;

    const { header, bodyVars, headerTextVars, buttonUrlVars, isMediaHeader } = templateMeta;
    const { canSend, fieldErrors } = validationState;
    const recipientName = user?.name || t('clientChat.clientFallback');
    const mediaUrl = String(headerParams[0] || '').trim();
    const hasMediaReady = isMediaHeader && Boolean(mediaUrl);

    const previewBody = selectedTemplate
        ? fillBodyPreviewText(
            getTemplateBodyDisplayText(selectedTemplate),
            bodyParams,
            bodyVars.keys,
            bodyVars.usesNamed,
        )
        : '';

    const previewHeaderText = header?.text
        ? fillBodyPreviewText(header.text, headerParams, headerTextVars.keys || [], headerTextVars.usesNamed)
        : '';

    const getFileAccept = (format) => {
        if (format === 'IMAGE') return 'image/*';
        if (format === 'VIDEO') return '.mp4,video/mp4';
        return '.pdf,application/pdf';
    };

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-slate-900/45 backdrop-blur-[2px]"
            onClick={(e) => e.target === e.currentTarget && onClose()}
        >
            <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="bg-white rounded-2xl shadow-[0_24px_80px_-20px_rgba(15,23,42,0.35)] w-full max-w-[760px] overflow-hidden border border-[#e9edef] flex flex-col h-[min(88vh,720px)] max-h-[88vh]"
            >
                <div className="shrink-0 border-b border-[#e9edef] bg-white">
                    <div className="h-1 bg-gradient-to-r from-[#1d4ed8] via-[#3b82f6] to-[#93c5fd]" />
                    <div className="px-5 py-3 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2.5 min-w-0">
                            {step === 2 && (
                                <button
                                    type="button"
                                    onClick={() => setStep(1)}
                                    className="p-1.5 rounded-lg text-[#667781] hover:text-[#1d4ed8] hover:bg-[#f0f2f5] transition-colors shrink-0"
                                    aria-label={t('clientChat.templateStepChoose')}
                                >
                                    <ArrowLeft size={16} />
                                </button>
                            )}
                            <div className="min-w-0">
                                <h3 className="text-[14px] font-semibold text-[#111b21] leading-tight truncate">
                                    {step === 1 ? t('clientChat.sendTemplateMessage') : t('clientChat.customizeTemplate')}
                                </h3>
                                <p className="text-[11px] text-[#667781] truncate">
                                    {step === 1
                                        ? t('clientChat.sendTemplateSubtitle')
                                        : `${t('clientChat.sendingTo')} ${recipientName}`}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                            <div className="hidden sm:flex items-center gap-1.5">
                                <span className={`h-1.5 w-6 rounded-full transition-colors ${step >= 1 ? 'bg-[#1d4ed8]' : 'bg-[#e9edef]'}`} />
                                <span className={`h-1.5 w-6 rounded-full transition-colors ${step >= 2 ? 'bg-[#1d4ed8]' : 'bg-[#e9edef]'}`} />
                            </div>
                            <button
                                type="button"
                                onClick={onClose}
                                className="p-1.5 rounded-lg text-[#8696a0] hover:text-[#111b21] hover:bg-[#f0f2f5] transition-colors"
                            >
                                <X size={16} />
                            </button>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
                <AnimatePresence mode="wait">
                    {step === 1 ? (
                        <motion.div
                            key="step-1"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.15 }}
                            className="flex flex-col flex-1 min-h-0"
                        >
                            <div className="shrink-0 px-5 py-3 border-b border-[#f0f2f5] bg-white">
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8696a0]" size={14} />
                                    <input
                                        type="text"
                                        placeholder={t('clientChat.searchTemplates')}
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        className="w-full h-9 pl-9 pr-3 bg-[#f8fafc] border border-[#e9edef] rounded-lg text-[12px] text-[#111b21] placeholder:text-[#8696a0] focus:bg-white focus:border-[#93c5fd] focus:outline-none transition-colors"
                                    />
                                </div>

                                <div className="mt-1.5 flex items-center justify-end">
                                    <button
                                        type="button"
                                        onClick={() => setCustomExpanded((open) => !open)}
                                        className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-[#1d4ed8] hover:bg-[#eff6ff] transition-colors"
                                        aria-expanded={customExpanded}
                                    >
                                        <MessageSquare size={12} strokeWidth={2.25} />
                                        <span>{t('clientChat.customMessage')}</span>
                                        <ChevronDown
                                            size={12}
                                            className={`transition-transform duration-200 ${
                                                customExpanded ? 'rotate-180' : ''
                                            }`}
                                        />
                                    </button>
                                </div>

                                <AnimatePresence initial={false}>
                                    {customExpanded && (
                                        <motion.div
                                            key="custom-message-panel"
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: 'auto', opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.18, ease: 'easeOut' }}
                                            className="overflow-hidden"
                                        >
                                            <div className="pt-2">
                                                {isSessionInactive ? (
                                                    <div className="rounded-lg border border-[#fde68a] bg-[#fffbeb] px-3 py-2.5">
                                                        <p className="text-[12px] leading-snug text-[#92400e]">
                                                            {t('clientChat.customMessageInactive')}
                                                        </p>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-2 rounded-xl border border-[#e9edef] bg-[#f8fafc] px-2.5 py-1.5 transition-colors focus-within:border-[#93c5fd] focus-within:bg-white">
                                                        <textarea
                                                            value={customMessage}
                                                            onChange={(e) => setCustomMessage(e.target.value)}
                                                            onKeyDown={handleCustomKeyDown}
                                                            placeholder={t('clientChat.typeMessage')}
                                                            rows={1}
                                                            disabled={isSendingCustom}
                                                            className="min-h-[36px] max-h-24 flex-1 min-w-0 resize-none bg-transparent py-2 text-[13px] leading-5 text-[#111b21] outline-none placeholder:text-[#8696a0] disabled:opacity-60 custom-scrollbar"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={handleSendCustomMessage}
                                                            disabled={isSendingCustom || !customMessage.trim()}
                                                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
                                                                !isSendingCustom && customMessage.trim()
                                                                    ? 'bg-[#1d4ed8] text-white hover:bg-[#1e40af]'
                                                                    : 'bg-[#e9edef] text-[#8696a0] cursor-not-allowed'
                                                            }`}
                                                            aria-label={t('clientChat.sendTemplate')}
                                                            title={t('clientChat.sendTemplate')}
                                                        >
                                                            {isSendingCustom ? (
                                                                <Loader2 size={15} className="animate-spin" />
                                                            ) : (
                                                                <Send size={15} strokeWidth={2.25} />
                                                            )}
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            <div className="flex-1 min-h-0 overflow-y-scroll overflow-x-hidden px-5 py-4 modal-scrollbar">
                                {loading ? (
                                    <div className="py-16 flex flex-col items-center gap-2.5">
                                        <Loader2 className="animate-spin text-[#1d4ed8]" size={24} />
                                        <p className="text-[12px] text-[#667781]">{t('clientChat.loadingTemplates')}</p>
                                    </div>
                                ) : filtered.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {filtered.map((tpl) => {
                                            const summary = getTemplateSummary(tpl);
                                            const displayName = tpl.name?.replace(/_/g, ' ');

                                            return (
                                                <button
                                                    key={tpl.id}
                                                    type="button"
                                                    onClick={() => handleSelectTemplate(tpl)}
                                                    className="group text-left rounded-xl border border-[#e9edef] bg-white p-3.5 hover:border-[#93c5fd] hover:shadow-[0_8px_24px_-16px_rgba(29,78,216,0.45)] transition-all"
                                                >
                                                    <div className="flex items-start justify-between gap-2 mb-2.5">
                                                        <div className="min-w-0">
                                                            <p className="text-[13px] font-semibold text-[#111b21] truncate" title={displayName}>
                                                                {displayName}
                                                            </p>
                                                            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                                                <span className="inline-flex px-1.5 py-0.5 rounded-md bg-[#f0f2f5] text-[9px] font-semibold text-[#667781] uppercase">
                                                                    {tpl.language || 'en'}
                                                                </span>
                                                                {summary.headerFormat && MEDIA_HEADER_FORMATS.includes(summary.headerFormat) && (
                                                                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#f0f2f5] text-[9px] font-semibold text-[#667781]">
                                                                        <ImageIcon size={9} />
                                                                        {summary.headerFormat.toLowerCase()}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <ChevronRight size={14} className="text-[#c5cdd3] group-hover:text-[#1d4ed8] group-hover:translate-x-0.5 transition-all shrink-0 mt-0.5" />
                                                    </div>

                                                    <div className="rounded-lg bg-[#f8fafc] border border-[#eef2f6] p-2.5 min-h-[72px]">
                                                        {summary.headerText && (
                                                            <p className="text-[10px] font-semibold text-[#3b4a54] mb-1 line-clamp-1">
                                                                {highlightPlaceholders(summary.headerText)}
                                                            </p>
                                                        )}
                                                        <p className="text-[11px] leading-[1.45] text-[#3b4a54] line-clamp-3">
                                                            {summary.bodyText
                                                                ? highlightPlaceholders(summary.bodyText)
                                                                : <span className="text-[#8696a0] italic">—</span>}
                                                        </p>
                                                        {summary.footerText && (
                                                            <p className="text-[9px] text-[#8696a0] mt-1.5 pt-1.5 border-t border-[#e9edef] line-clamp-1">
                                                                {summary.footerText}
                                                            </p>
                                                        )}
                                                    </div>

                                                    {summary.buttons.length > 0 && (
                                                        <div className="mt-2 flex flex-wrap gap-1">
                                                            {summary.buttons.slice(0, 2).map((btn, i) => (
                                                                <span
                                                                    key={i}
                                                                    className="px-1.5 py-0.5 rounded border border-[#dbe4e7] bg-white text-[9px] font-medium text-[#1e40af] truncate max-w-[110px]"
                                                                >
                                                                    {btn.text}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="py-16 text-center px-6">
                                        <div className="w-10 h-10 rounded-xl bg-[#f0f2f5] flex items-center justify-center mx-auto mb-3">
                                            <FileText size={18} className="text-[#8696a0]" />
                                        </div>
                                        <p className="text-[13px] font-semibold text-[#3b4a54]">{t('clientChat.noTemplatesFound')}</p>
                                        <p className="text-[11px] text-[#8696a0] mt-1">{t('clientChat.noTemplatesHint')}</p>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="step-2"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.15 }}
                            className="flex flex-col flex-1 min-h-0"
                        >
                            <div className="flex-1 min-h-0 overflow-y-scroll overflow-x-hidden modal-scrollbar">
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 lg:divide-x divide-[#e9edef]">
                                    <div className="p-5">
                                        <div className="flex items-center gap-1.5 mb-3">
                                            <Eye size={13} className="text-[#1d4ed8]" />
                                            <span className="text-[11px] font-semibold text-[#667781] uppercase tracking-wide">
                                                {t('clientChat.messagePreview')}
                                            </span>
                                        </div>

                                        {selectedTemplate && (
                                            <p className="text-[12px] font-semibold text-[#111b21] mb-3 truncate">
                                                {selectedTemplate.name?.replace(/_/g, ' ')}
                                            </p>
                                        )}

                                        <div className="rounded-xl bg-[#e5ddd5] p-3.5 border border-[#d1d7db]">
                                            <div className="bg-white rounded-lg rounded-tl-none shadow-sm overflow-hidden max-w-[300px]">
                                                {header && (
                                                    <div className="border-b border-[#e9edef]">
                                                        {isMediaHeader ? (
                                                            hasMediaReady ? (
                                                                header.format === 'IMAGE' && /^https?:\/\//i.test(mediaUrl) ? (
                                                                    <img src={mediaUrl} alt="" className="w-full h-32 object-cover" />
                                                                ) : header.format === 'VIDEO' ? (
                                                                    <div className="h-24 bg-[#111b21] flex items-center justify-center">
                                                                        <PlayCircle size={28} className="text-white/90" />
                                                                    </div>
                                                                ) : (
                                                                    <div className="px-3 py-3 flex items-center gap-2 text-[11px] text-[#1e40af]">
                                                                        <FileText size={14} />
                                                                        {humanizeLabel(header.format)}
                                                                    </div>
                                                                )
                                                            ) : (
                                                                <div className="px-3 py-2.5 text-[10px] text-[#8696a0]">
                                                                    {t('clientChat.noMediaUploaded')}
                                                                </div>
                                                            )
                                                        ) : (
                                                            <p className="px-3 pt-3 text-[12px] font-semibold text-[#111b21] whitespace-pre-wrap">
                                                                {previewHeaderText}
                                                            </p>
                                                        )}
                                                    </div>
                                                )}
                                                <p className="px-3 py-3 text-[12px] text-[#3b4a54] leading-relaxed whitespace-pre-wrap">
                                                    {previewBody}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-5 space-y-4 bg-[#fafbfc]">
                                        {isMediaHeader && (
                                            <div className={`space-y-3 rounded-xl border bg-white p-3 ${fieldErrors.media ? 'border-[#fca5a5]' : 'border-[#e9edef]'}`}>
                                                <div className="flex items-center justify-between gap-2">
                                                    <p className="text-[10px] font-semibold uppercase tracking-wide text-[#667781]">
                                                        {t('clientChat.headerMedia').replace('{type}', humanizeLabel(header.format).toLowerCase())}
                                                        <span className="text-[#e53935] ml-0.5">*</span>
                                                    </p>
                                                    {hasMediaReady && (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#dcfce7] text-[#15803d] text-[10px] font-semibold border border-[#86efac]">
                                                            <CheckCircle2 size={10} />
                                                            {t('clientChat.templateUploadedBadge')}
                                                        </span>
                                                    )}
                                                </div>

                                                {fieldErrors.media && !hasMediaReady && (
                                                    <p className="text-[10px] font-medium text-[#e53935]">
                                                        {t('clientChat.fieldRequired')}
                                                    </p>
                                                )}

                                                {hasMediaReady ? (
                                                    <div className="flex items-center gap-3 rounded-xl border border-[#86efac] bg-[#f0fdf4] p-3">
                                                        {header.format === 'IMAGE' && /^https?:\/\//i.test(mediaUrl) ? (
                                                            <img
                                                                src={mediaUrl}
                                                                alt=""
                                                                className="h-14 w-14 shrink-0 rounded-lg border border-[#bbf7d0] object-cover"
                                                            />
                                                        ) : (
                                                            <CheckCircle2 size={16} className="shrink-0 text-[#16a34a]" />
                                                        )}
                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-[11px] font-semibold text-[#15803d] truncate">
                                                                {humanizeLabel(header.format)}
                                                            </p>
                                                            <p className="truncate text-[10px] text-[#16a34a]/80">{mediaUrl}</p>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => setHeaderParams([''])}
                                                            className="shrink-0 text-[10px] font-semibold text-[#667781] hover:text-[#e53935]"
                                                        >
                                                            {t('clientChat.templateRemoveMedia')}
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div className={`relative flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed px-3 py-4 transition-colors hover:border-[#93c5fd] hover:bg-white ${fieldErrors.media ? 'border-[#fca5a5] bg-[#fef2f2]' : 'border-[#e9edef] bg-[#f8fafc]'}`}>
                                                        <input
                                                            type="file"
                                                            className="absolute inset-0 cursor-pointer opacity-0"
                                                            accept={getFileAccept(header.format)}
                                                            onChange={(e) => handleMediaUpload(e, header.format)}
                                                        />
                                                        {isUploading ? (
                                                            <>
                                                                <Loader2 size={16} className="animate-spin text-[#1d4ed8]" />
                                                                <span className="text-[11px] font-medium text-[#667781]">
                                                                    {t('clientChat.uploadingMedia')}
                                                                </span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <UploadCloud size={16} className="text-[#1d4ed8]" />
                                                                <span className="text-[11px] font-medium text-[#111b21]">
                                                                    {t('clientChat.templateUploadNew').replace('{type}', humanizeLabel(header.format).toLowerCase())}
                                                                </span>
                                                            </>
                                                        )}
                                                    </div>
                                                )}

                                                <div className="relative">
                                                    <Globe className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8696a0]" size={12} />
                                                    <input
                                                        type="text"
                                                        value={headerParams[0] || ''}
                                                        onChange={(e) => setHeaderParams([e.target.value])}
                                                        placeholder={t('clientChat.templateMediaUrlPlaceholder')}
                                                        className={`w-full rounded-lg border bg-[#f8fafc] py-2 pl-8 pr-3 text-[11px] text-[#111b21] outline-none transition-colors placeholder:text-[#8696a0] focus:border-[#1d4ed8] ${fieldErrors.media && !hasMediaReady ? 'border-[#fca5a5]' : 'border-[#e9edef]'}`}
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        {templateMeta.hasHeaderVars && !isMediaHeader && (
                                            <div className="space-y-2 rounded-xl border border-[#e9edef] bg-white p-3">
                                                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#667781]">
                                                    {t('clientChat.headerFields')}
                                                </p>
                                                {headerParams.map((val, idx) => {
                                                    const varLabel = headerTextVars.usesNamed
                                                        ? `{{${headerTextVars.keys[idx]}}}`
                                                        : `{{${idx + 1}}}`;
                                                    const hasError = fieldErrors.header[idx];
                                                    return (
                                                        <div key={`h-${idx}`}>
                                                            <label className="mb-1 block text-[9px] font-medium text-[#1e40af]">
                                                                {varLabel}
                                                                <span className="text-[#e53935] ml-0.5">*</span>
                                                            </label>
                                                            <input
                                                                type="text"
                                                                value={val}
                                                                onChange={(e) => {
                                                                    const next = [...headerParams];
                                                                    next[idx] = e.target.value;
                                                                    setHeaderParams(next);
                                                                }}
                                                                placeholder={t('clientChat.enterHeaderField')}
                                                                className={`w-full rounded-lg border bg-[#f8fafc] px-2.5 py-2 text-[11px] text-[#111b21] outline-none transition-colors focus:border-[#1d4ed8] ${hasError ? 'border-[#fca5a5]' : 'border-[#e9edef]'}`}
                                                            />
                                                            {hasError && (
                                                                <p className="mt-1 text-[10px] font-medium text-[#e53935]">
                                                                    {t('clientChat.fieldRequired')}
                                                                </p>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}

                                        {bodyParams.length > 0 && (
                                            <div className="space-y-2 rounded-xl border border-[#e9edef] bg-white p-3">
                                                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#667781]">
                                                    {t('clientChat.messageFields')}
                                                </p>
                                                {bodyParams.map((val, idx) => {
                                                    const varLabel = bodyVars.usesNamed
                                                        ? `{{${bodyVars.keys[idx]}}}`
                                                        : `{{${idx + 1}}}`;
                                                    const exampleVal = bodyVars.examples[idx] || t('clientChat.enterMessageField');
                                                    const hasError = fieldErrors.body[idx];
                                                    return (
                                                        <div key={`b-${idx}`}>
                                                            <label className="mb-1 flex items-center gap-1 text-[9px] font-medium text-[#1e40af]">
                                                                <span className="rounded bg-[#dbeafe] px-1 py-0.5 text-[8px] font-bold text-[#1d4ed8]">{varLabel}</span>
                                                                <span className="text-[#e53935]">*</span>
                                                                {bodyVars.examples[idx] ? (
                                                                    <span className="font-normal text-[#8696a0]">e.g. {bodyVars.examples[idx]}</span>
                                                                ) : null}
                                                            </label>
                                                            <input
                                                                type="text"
                                                                value={val}
                                                                onChange={(e) => {
                                                                    const next = [...bodyParams];
                                                                    next[idx] = e.target.value;
                                                                    setBodyParams(next);
                                                                }}
                                                                placeholder={String(exampleVal)}
                                                                className={`w-full rounded-lg border bg-[#f8fafc] px-2.5 py-2 text-[11px] text-[#111b21] outline-none transition-colors focus:border-[#1d4ed8] ${hasError ? 'border-[#fca5a5]' : 'border-[#e9edef]'}`}
                                                            />
                                                            {hasError && (
                                                                <p className="mt-1 text-[10px] font-medium text-[#e53935]">
                                                                    {t('clientChat.fieldRequired')}
                                                                </p>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}

                                        {buttonUrlVars.count > 0 && (
                                            <div className="space-y-2 rounded-xl border border-[#e9edef] bg-white p-3">
                                                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#667781]">
                                                    {t('clientChat.templateButtonLinks')}
                                                </p>
                                                {buttonUrlVars.slots.map((slot, idx) => {
                                                    const hasError = fieldErrors.button[idx];
                                                    return (
                                                    <div key={slot.columnKey}>
                                                        <label className="mb-1 block text-[9px] font-medium text-[#1e40af]">
                                                            {slot.buttonText}
                                                            <span className="text-[#e53935] ml-0.5">*</span>
                                                        </label>
                                                        {slot.urlBase ? (
                                                            <p className="mb-1 truncate text-[9px] text-[#8696a0]" title={slot.urlBase}>
                                                                {t('clientChat.templateButtonUrlBase').replace('{url}', slot.urlBase)}
                                                            </p>
                                                        ) : null}
                                                        <input
                                                            type="text"
                                                            value={buttonParams[idx] || ''}
                                                            onChange={(e) => {
                                                                const next = [...buttonParams];
                                                                next[idx] = e.target.value;
                                                                setButtonParams(next);
                                                            }}
                                                            placeholder={slot.exampleSuffix || '?mobile=919876543210'}
                                                            className={`w-full rounded-lg border bg-[#f8fafc] px-2.5 py-2 text-[11px] text-[#111b21] outline-none transition-colors focus:border-[#1d4ed8] ${hasError ? 'border-[#fca5a5]' : 'border-[#e9edef]'}`}
                                                        />
                                                        {hasError && (
                                                            <p className="mt-1 text-[10px] font-medium text-[#e53935]">
                                                                {t('clientChat.fieldRequired')}
                                                            </p>
                                                        )}
                                                    </div>
                                                    );
                                                })}
                                            </div>
                                        )}

                                        {!isMediaHeader && bodyParams.length === 0 && !templateMeta.hasHeaderVars && buttonUrlVars.count === 0 && (
                                            <div className="flex items-center gap-2.5 rounded-xl border border-[#86efac] bg-[#f0fdf4] px-4 py-3">
                                                <CheckCircle2 size={16} className="shrink-0 text-[#16a34a]" />
                                                <p className="text-[12px] font-semibold text-[#15803d]">
                                                    {t('clientChat.templateReadyNoFields')}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="shrink-0 px-5 py-3.5 border-t border-[#e9edef] bg-white flex items-center justify-end gap-2.5 z-10">
                                <button
                                    type="button"
                                    onClick={() => setStep(1)}
                                    className="h-9 px-4 rounded-lg text-[12px] font-semibold text-[#667781] hover:bg-[#f0f2f5] transition-colors"
                                >
                                    {t('clientChat.templateStepChoose')}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleDeploy}
                                    disabled={isSending || isUploading || !canSend}
                                    className="h-9 px-5 rounded-lg inline-flex items-center gap-2 text-[12px] font-semibold bg-[#1d4ed8] hover:bg-[#1e40af] text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isSending ? (
                                        <>
                                            <Loader2 className="animate-spin" size={14} />
                                            {t('clientChat.sendingTemplate')}
                                        </>
                                    ) : (
                                        <>
                                            <Send size={14} />
                                            {t('clientChat.sendTemplate')}
                                        </>
                                    )}
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
                </div>
            </motion.div>
        </div>
    );
};

export default DeployTemplateModal;
