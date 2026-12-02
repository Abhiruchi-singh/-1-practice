import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  ArrowLeft,
  Send,
  Users,
  Search,
  Check,
  X,
  MessageSquare,
  Loader2,
  Info,
  ChevronRight,
  ExternalLink,
  UserCheck,
  Clock,
  ArrowRight,
} from 'lucide-react';
import PageWrapper, { ActionBtn } from '../Layout/PageWrapper';
import marketingService, { getUserIdFromToken } from '../../services/marketingService';
import {
  parseTemplatesApiResponse,
  parseTemplateComponents,
  getTemplateBodyVariables,
  getTemplateBodyDisplayText,
  buildExecuteTemplateParams,
} from '../../utils/whatsappTemplateVariables';
import { useToast } from '../shared/Toast';
import { isConsentTemplate } from './templateComplianceUtils';
import {
  getContactOptInState,
  isContactEligibleForConsentMode,
} from './campaignAudienceUtils';
import {
  buildCampaignMember,
  formatCampaignMemberMobile,
  resolveContactDisplayName,
  resolveContactMemberId,
} from '../../constants/countryCodes';

export default function ConsentCampaignPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const stateContacts = location.state?.targetContacts;
  const returnToStep = location.state?.returnToStep || 1;

  // Data states
  const [allContacts, setAllContacts] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [selectedContactIds, setSelectedContactIds] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState('');

  // Loading & Submission states
  const [isLoadingContacts, setIsLoadingContacts] = useState(false);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sendProgress, setSendProgress] = useState({ current: 0, total: 0, successCount: 0, failCount: 0 });

  // Confirmation & Auto-redirect states
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [confirmationData, setConfirmationData] = useState({ sentCount: 0, failedCount: 0 });
  const [countdown, setCountdown] = useState(4);
  const countdownTimerRef = useRef(null);

  // Normalize contacts
  const normalizeRow = useCallback((row) => {
    const member = buildCampaignMember(row);
    const contactId = resolveContactMemberId(row) ?? member.member_id;
    const displayName = resolveContactDisplayName(row);
    return {
      ...row,
      id: contactId,
      member_id: contactId,
      contact_id: contactId,
      contact_name: displayName,
      name: displayName,
      contact_number: member.contact_number,
      country_code: member.country_code,
      mobile: row.mobile ?? member.contact_number,
    };
  }, []);

  // Fetch Templates
  const fetchTemplates = useCallback(async () => {
    try {
      setIsLoadingTemplates(true);
      const res = await marketingService.fetchTemplatesList({ onlyConsentTemplates: true });
      const list = parseTemplatesApiResponse(res);
      const approved = (list || []).filter((t) => t.status === 'APPROVED');
      setTemplates(approved);

      // Find first consent template if available
      const firstConsent = approved.find(isConsentTemplate);
      if (firstConsent) {
        setSelectedTemplateId(String(firstConsent.id || firstConsent.templateId));
      } else if (approved.length > 0) {
        setSelectedTemplateId(String(approved[0].id || approved[0].templateId));
      }
    } catch (err) {
      console.error('Error fetching templates:', err);
      toast.error('Failed to load templates');
    } finally {
      setIsLoadingTemplates(false);
    }
  }, [toast]);

  // Fetch Contacts if not provided via navigation state
  const fetchContacts = useCallback(async () => {
    if (Array.isArray(stateContacts) && stateContacts.length > 0) {
      const normalized = stateContacts.map(normalizeRow);
      setAllContacts(normalized);
      const pendingIds = new Set(
        normalized
          .filter((c) => getContactOptInState(c) === 'pending')
          .map((c) => String(c.id || c.contact_number || c.mobile))
      );
      setSelectedContactIds(pendingIds);
      return;
    }

    try {
      setIsLoadingContacts(true);
      const res = await marketingService.getContacts(1, 100);
      const raw = res?.data || res?.response?.data || res?.response || [];
      const list = Array.isArray(raw) ? raw.map(normalizeRow) : [];
      setAllContacts(list);

      // Pre-select all pending contacts
      const pendingIds = new Set(
        list
          .filter((c) => getContactOptInState(c) === 'pending')
          .map((c) => String(c.id || c.contact_number || c.mobile))
      );
      setSelectedContactIds(pendingIds);
    } catch (err) {
      console.error('Error fetching contacts:', err);
      toast.error('Failed to load contacts');
    } finally {
      setIsLoadingContacts(false);
    }
  }, [stateContacts, normalizeRow, toast]);

  useEffect(() => {
    fetchTemplates();
    fetchContacts();
  }, [fetchTemplates, fetchContacts]);

  // Filter pending contacts
  const pendingContacts = useMemo(() => {
    return allContacts.filter((c) => getContactOptInState(c) === 'pending');
  }, [allContacts]);

  const optedInContacts = useMemo(() => {
    return allContacts.filter((c) => getContactOptInState(c) === 'opted_in');
  }, [allContacts]);

  const optedOutContacts = useMemo(() => {
    return allContacts.filter((c) => getContactOptInState(c) === 'opted_out');
  }, [allContacts]);

  // Search filtered pending contacts
  const filteredPendingContacts = useMemo(() => {
    if (!searchQuery.trim()) return pendingContacts;
    const q = searchQuery.toLowerCase().trim();
    return pendingContacts.filter((c) => {
      const name = (c.name || c.contact_name || '').toLowerCase();
      const phone = (c.contact_number || c.mobile || '').toLowerCase();
      return name.includes(q) || phone.includes(q);
    });
  }, [pendingContacts, searchQuery]);

  // Approved and consent templates
  const consentTemplates = useMemo(() => {
    return templates.filter(isConsentTemplate);
  }, [templates]);

  const selectableTemplates = useMemo(() => {
    return consentTemplates.length > 0 ? consentTemplates : templates;
  }, [consentTemplates, templates]);

  const selectedTemplate = useMemo(() => {
    return (
      selectableTemplates.find((t) => String(t.id || t.templateId) === String(selectedTemplateId)) ||
      selectableTemplates[0] ||
      null
    );
  }, [selectableTemplates, selectedTemplateId]);

  // Template preview elements
  const templateBodyText = useMemo(() => {
    if (!selectedTemplate) return '';
    return (
      selectedTemplate.messageBody ||
      selectedTemplate.components?.find?.((c) => c.type === 'BODY')?.text ||
      'Hi {{1}}, we would love to send you updates, exclusive offers, and news on WhatsApp. Reply YES to opt-in or STOP to unsubscribe.'
    );
  }, [selectedTemplate]);

  const templateButtons = useMemo(() => {
    if (!selectedTemplate) return [];
    return (
      selectedTemplate.buttons ||
      selectedTemplate.components?.find?.((c) => c.type === 'BUTTONS')?.buttons ||
      []
    );
  }, [selectedTemplate]);

  // Contact selection handlers
  const handleToggleSelectAll = () => {
    if (selectedContactIds.size === filteredPendingContacts.length) {
      setSelectedContactIds(new Set());
    } else {
      const next = new Set(
        filteredPendingContacts.map((c) => String(c.id || c.contact_number || c.mobile))
      );
      setSelectedContactIds(next);
    }
  };

  const handleToggleContact = (idKey) => {
    const next = new Set(selectedContactIds);
    if (next.has(idKey)) {
      next.delete(idKey);
    } else {
      next.add(idKey);
    }
    setSelectedContactIds(next);
  };

  // Submission handler
  const handleSendConsentRequests = async () => {
    if (!selectedTemplate) {
      toast.error('Please select an approved consent template');
      return;
    }

    const contactsToSend = pendingContacts.filter((c) =>
      selectedContactIds.has(String(c.id || c.contact_number || c.mobile))
    );

    if (contactsToSend.length === 0) {
      toast.warning('Please select at least one contact with pending consent.');
      return;
    }

    setIsSubmitting(true);
    setSendProgress({ current: 0, total: contactsToSend.length, successCount: 0, failCount: 0 });

    let successCount = 0;
    let failCount = 0;
    let lastError = '';

    for (let i = 0; i < contactsToSend.length; i++) {
      const contact = contactsToSend[i];
      const phone = formatCampaignMemberMobile(contact);
      setSendProgress((prev) => ({ ...prev, current: i + 1 }));

      if (!phone) {
        failCount += 1;
        continue;
      }

      try {
        const bodyVars = getTemplateBodyVariables(selectedTemplate);
        const contactName = resolveContactDisplayName(contact);
        const bParams = (bodyVars?.keys || []).map((_, index) => {
          if (index === 0) return contactName === 'Unknown' ? 'Customer' : contactName;
          return '';
        });

        const {
          headerParams: finalHParams,
          bodyParams: finalBParams,
          buttonParams: finalButtonParams,
        } = buildExecuteTemplateParams(
          selectedTemplate,
          [],
          bParams,
          []
        );

        const payload = {
          userid: getUserIdFromToken(),
          templateName: selectedTemplate.name || selectedTemplate.templateName,
          languageCode: selectedTemplate.language || selectedTemplate.languageCode || 'en_US',
          messaging_product: 'whatsapp',
          contacts: [phone],
          headerParams: finalHParams,
          bodyParams: finalBParams,
          buttonParams: finalButtonParams,
          footerParams: [],
          templateId: selectedTemplate.id || selectedTemplate.templateId,
          channel: 'Whatsapp',
        };

        const res = await marketingService.testCampaign(payload);
        if (res?.responseCode === '00' || res?.status === 'success') {
          successCount += 1;
          setSendProgress((prev) => ({ ...prev, successCount }));
        } else {
          lastError = res?.responseMessage || res?.message || 'Failed to send WhatsApp message';
          failCount += 1;
          setSendProgress((prev) => ({ ...prev, failCount }));
        }
      } catch (err) {
        console.error('Error sending consent request to', phone, err);
        lastError = err?.message || 'Network error';
        failCount += 1;
        setSendProgress((prev) => ({ ...prev, failCount }));
      }
    }

    setIsSubmitting(false);

    if (successCount > 0) {
      setConfirmationData({ sentCount: successCount, failedCount: failCount });
      setShowConfirmation(true);
      setCountdown(4);
    } else {
      toast.error(lastError ? `Failed to send consent request: ${lastError}` : 'Failed to send consent requests. Please try again.');
    }
  };

  // Countdown & auto-redirect effect
  useEffect(() => {
    if (!showConfirmation) return;

    countdownTimerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownTimerRef.current);
          navigate('/dashboard/campaign/create', { state: { returnToStep } });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    };
  }, [showConfirmation, navigate, returnToStep]);

  const handleReturnNow = () => {
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    navigate('/dashboard/campaign/create', { state: { returnToStep } });
  };

  return (
    <PageWrapper
      title="Request WhatsApp Opt-In Consent"
      subtitle="Gather verified opt-in consent from pending contacts before sending marketing campaigns."
      contentClass="overflow-hidden"
      action={
        <ActionBtn
          icon={ArrowLeft}
          text="Back to Campaign Creation"
          onClick={() => navigate('/dashboard/campaign/create', { state: { returnToStep } })}
          variant="secondary"
        />
      }
    >
      <div className="h-full min-h-0 flex flex-col p-3 sm:p-4 gap-2.5 overflow-hidden">
        {/* ─── Concise Notice: Why Meta Needs Consent (shrink-0) ─── */}
        <div className="shrink-0 rounded-xl border border-amber-200/90 bg-amber-50/80 px-3.5 py-2 flex items-center justify-between gap-3 text-xs text-amber-950">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck size={16} className="text-amber-600 shrink-0" />
            <p className="truncate text-xs">
              <strong>Meta Policy:</strong> Verified opt-in consent is required before marketing broadcasts. Asking first prevents spam reports and protects quality rating.
            </p>
          </div>
          <span className="shrink-0 inline-flex items-center gap-1 font-semibold text-amber-800 bg-amber-100/90 px-2 py-0.5 rounded text-[11px] border border-amber-300">
            {pendingContacts.length} {pendingContacts.length === 1 ? 'contact' : 'contacts'} pending
          </span>
        </div>

        {/* ─── Main Interactive Workspace (flex-1 min-h-0 single viewport) ─── */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 overflow-hidden">
          {/* Left Column: Template Selection & Target Contacts (7 Cols) */}
          <div className="lg:col-span-7 flex flex-col min-h-0 gap-2.5 overflow-hidden">
            {/* Step 1: Select Consent Template (shrink-0) */}
            <div className="shrink-0 rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
              <div className="flex items-center justify-between gap-3 mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-600 font-bold text-[11px]">
                    1
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold text-slate-900 leading-tight">Select Approved Consent Template</h3>
                    <p className="text-[10px] text-slate-500 leading-tight truncate">
                      Pick the opt-in message to send — only approved consent templates are shown.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    navigate('/dashboard/template/create', {
                      state: { preselectPurpose: 'CONSENT' },
                    })
                  }
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded-md transition-colors cursor-pointer"
                >
                  <ExternalLink size={11} />
                  <span>Create Template</span>
                </button>
              </div>

              {isLoadingTemplates ? (
                <div className="py-4 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 size={14} className="animate-spin text-blue-600" />
                  <span>Loading approved templates...</span>
                </div>
              ) : selectableTemplates.length > 0 ? (
                <div className="max-h-48 space-y-1.5 overflow-y-auto pr-0.5">
                  {selectableTemplates.map((t) => {
                    const id = String(t.id || t.templateId);
                    const isSelected = String(selectedTemplateId) === id;
                    const isConsent = isConsentTemplate(t);
                    const snippet = t.messageBody || getTemplateBodyDisplayText(t);

                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSelectedTemplateId(id)}
                        disabled={isSubmitting}
                        aria-pressed={isSelected}
                        className={`w-full rounded-lg border p-2.5 text-left transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                          isSelected
                            ? 'border-emerald-500 bg-emerald-50/60 ring-1 ring-emerald-500/60'
                            : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <span
                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                              isSelected ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300 bg-white'
                            }`}
                          >
                            {isSelected && <Check size={10} strokeWidth={3} className="text-white" />}
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="truncate text-[11px] font-semibold text-slate-800">
                                {t.name || t.templateName}
                              </p>
                              {isConsent && (
                                <span className="shrink-0 inline-flex items-center gap-0.5 rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-700">
                                  <ShieldCheck size={9} /> Consent
                                </span>
                              )}
                            </div>

                            {snippet && (
                              <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-500">
                                {snippet}
                              </p>
                            )}

                            <div className="mt-1 flex flex-wrap items-center gap-1 text-[9px]">
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-medium text-slate-600">
                                {t.category || 'UTILITY'}
                              </span>
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">
                                {t.language || 'en'}
                              </span>
                              {t.status && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700">
                                  <CheckCircle2 size={9} /> {t.status}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 text-center">
                  <ShieldAlert size={18} className="mx-auto text-amber-600 mb-1" />
                  <h4 className="text-xs font-bold text-amber-900">No Approved Templates Found</h4>
                  <button
                    type="button"
                    onClick={() =>
                      navigate('/dashboard/template/create', {
                        state: { preselectPurpose: 'CONSENT' },
                      })
                    }
                    className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-semibold transition-colors cursor-pointer"
                  >
                    <span>Create Consent Template</span>
                    <ArrowRight size={11} />
                  </button>
                </div>
              )}
            </div>

            {/* Step 2: Audience Selection (flex-1 min-h-0 flex flex-col overflow-hidden) */}
            <div className="flex-1 min-h-0 flex flex-col rounded-xl border border-slate-200 bg-white p-3 shadow-xs overflow-hidden">
              <div className="flex items-center justify-between gap-3 mb-2 shrink-0">
                <div className="flex items-center gap-2">
                  <div className="flex h-5 w-5 items-center justify-center rounded-md bg-amber-50 text-amber-700 font-bold text-[11px]">
                    2
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 leading-tight">Contacts Pending Consent</h3>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                  <Clock size={10} /> {selectedContactIds.size} of {pendingContacts.length} selected
                </span>
              </div>

              {/* Search & Select All Bar (shrink-0) */}
              <div className="flex items-center justify-between gap-2 mb-2 shrink-0">
                <div className="relative flex-1">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search pending contacts by name or phone..."
                    className="w-full text-xs rounded-lg border border-slate-200 bg-slate-50/50 pl-8 pr-2.5 py-1.5 text-slate-800 outline-none focus:border-blue-600 focus:bg-white focus:ring-1 focus:ring-blue-600 transition-all"
                  />
                </div>

                {filteredPendingContacts.length > 0 && (
                  <button
                    type="button"
                    onClick={handleToggleSelectAll}
                    className="shrink-0 text-[11px] font-semibold text-blue-600 hover:text-blue-700 px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50/50 hover:bg-blue-50 transition-colors cursor-pointer"
                  >
                    {selectedContactIds.size === filteredPendingContacts.length ? 'Deselect All' : 'Select All'}
                  </button>
                )}
              </div>

              {/* Contacts List (flex-1 min-h-0 internal scroll) */}
              {isLoadingContacts ? (
                <div className="flex-1 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 size={16} className="animate-spin text-amber-600" />
                  <span>Loading pending contacts...</span>
                </div>
              ) : filteredPendingContacts.length > 0 ? (
                <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-100 rounded-lg border border-slate-200 pr-1">
                  {filteredPendingContacts.map((contact, idx) => {
                    const key = String(contact.id || contact.contact_number || contact.mobile || idx);
                    const isChecked = selectedContactIds.has(key);
                    const name = contact.name || contact.contact_name || 'Customer';
                    const phone = contact.contact_number || contact.mobile || 'No phone';

                    return (
                      <div
                        key={key}
                        onClick={() => handleToggleContact(key)}
                        className={`flex items-center justify-between p-2 text-xs transition-colors cursor-pointer ${
                          isChecked ? 'bg-amber-50/40 hover:bg-amber-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleContact(key)}
                            onClick={(e) => e.stopPropagation()}
                            className="rounded border-slate-300 text-amber-600 focus:ring-amber-500 h-3.5 w-3.5 cursor-pointer"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-800 text-[11px] truncate leading-tight">{name}</p>
                            <p className="text-[10px] text-slate-500 font-mono leading-tight">{phone}</p>
                          </div>
                        </div>

                        <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[9px] font-semibold bg-amber-100/70 text-amber-800 border border-amber-200">
                          Pending
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-4 text-center">
                  <UserCheck size={24} className="mx-auto text-emerald-600 mb-1" />
                  <h4 className="text-xs font-bold text-slate-800">
                    {searchQuery ? 'No matching contacts' : 'No Contacts Pending Consent'}
                  </h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    All contacts have already consented or opted out.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard/campaign/create', { state: { returnToStep } })}
                    className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-semibold transition-colors cursor-pointer"
                  >
                    <span>Return to Create Campaign</span>
                    <ArrowRight size={11} />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Live WhatsApp Message Preview & Summary (5 Cols) */}
          <div className="lg:col-span-5 flex flex-col min-h-0 gap-2.5 overflow-hidden">
            {/* WhatsApp Simulator Frame (flex-1 min-h-0 flex flex-col overflow-hidden) */}
            <div className="flex-1 min-h-0 flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
              <div className="bg-[#075E54] px-3.5 py-2 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-6 rounded-full bg-white/20 flex items-center justify-center font-bold text-[10px] text-white">
                    WA
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white leading-tight">Consent Request Preview</h4>
                    <p className="text-[10px] text-emerald-200 leading-none">Official WhatsApp Message</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-[10px] font-medium text-emerald-100 bg-white/10 border border-white/20 px-2 py-0.5 rounded-full">
                  <span>Encrypted</span>
                </div>
              </div>

              {/* Chat bubble background (flex-1 min-h-0 overflow-y-auto) */}
              <div className="flex-1 min-h-0 overflow-y-auto bg-[#efeae2] p-3 flex flex-col justify-end">
                <div className="max-w-[95%] rounded-xl bg-white p-2.5 shadow-2xs border border-slate-200/60 space-y-1.5">
                  {/* Body Text */}
                  <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
                    {templateBodyText.replace(/\{\{1\}\}/g, 'Customer')}
                  </p>

                  <div className="text-right">
                    <span className="text-[9px] text-slate-400">12:00 PM</span>
                  </div>

                  {/* Buttons */}
                  {templateButtons.length > 0 ? (
                    <div className="pt-1.5 border-t border-slate-100 flex flex-col gap-1">
                      {templateButtons.map((btn, idx) => (
                        <div
                          key={idx}
                          className="w-full py-1 px-2.5 rounded-md bg-slate-50 border border-slate-200 text-center text-[11px] font-semibold text-blue-600 flex items-center justify-center gap-1 shadow-2xs"
                        >
                          <MessageSquare size={11} />
                          <span>{btn.text || btn}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="pt-1.5 border-t border-slate-100 flex flex-col gap-1">
                      <div className="w-full py-1 px-2.5 rounded-md bg-emerald-50 border border-emerald-200 text-center text-[11px] font-semibold text-emerald-700 flex items-center justify-center gap-1">
                        <Check size={11} />
                        <span>Yes, I Agree</span>
                      </div>
                      <div className="w-full py-1 px-2.5 rounded-md bg-slate-50 border border-slate-200 text-center text-[11px] font-semibold text-slate-600 flex items-center justify-center gap-1">
                        <span>Stop</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-2 text-center text-[9px] text-slate-500">
                  💡 When recipients tap &quot;Yes&quot;, status updates to <strong>Opted In</strong>.
                </div>
              </div>
            </div>

            {/* Action Card (shrink-0) */}
            <div className="shrink-0 rounded-xl border border-slate-200 bg-white p-3 shadow-xs space-y-2.5">
              <div className="space-y-1 text-xs">
                <div className="flex items-center justify-between py-0.5 border-b border-slate-100">
                  <span className="text-slate-500">Recipients:</span>
                  <span className="font-bold text-slate-800">{selectedContactIds.size} Contacts</span>
                </div>
                <div className="flex items-center justify-between py-0.5 border-b border-slate-100">
                  <span className="text-slate-500">Template:</span>
                  <span className="font-semibold text-slate-800 truncate max-w-[180px]">
                    {selectedTemplate?.name || selectedTemplate?.templateName || 'None selected'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-0.5">
                  <span className="text-slate-500">Channel:</span>
                  <span className="font-semibold text-emerald-600">WhatsApp Official API</span>
                </div>
              </div>

              {/* Progress indicator during submission */}
              {isSubmitting && (
                <div className="rounded-lg border border-blue-200 bg-blue-50/80 p-2 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-blue-900 font-semibold">
                    <span className="flex items-center gap-1">
                      <Loader2 size={12} className="animate-spin text-blue-600" />
                      Sending consent...
                    </span>
                    <span>
                      {sendProgress.current} / {sendProgress.total}
                    </span>
                  </div>
                  <div className="w-full bg-blue-200 rounded-full h-1 overflow-hidden">
                    <div
                      className="bg-blue-600 h-1 rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.round((sendProgress.current / (sendProgress.total || 1)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="button"
                onClick={handleSendConsentRequests}
                disabled={isSubmitting || selectedContactIds.size === 0 || !selectedTemplate}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-600 via-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 active:from-amber-800 active:to-orange-800 text-white font-bold text-xs shadow-md shadow-amber-600/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Sending Consent Requests...</span>
                  </>
                ) : (
                  <>
                    <Send size={14} />
                    <span>
                      Send Consent Requests ({selectedContactIds.size} {selectedContactIds.size === 1 ? 'Contact' : 'Contacts'})
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Confirmation & Auto-Redirect Modal ─── */}
      <AnimatePresence>
        {showConfirmation && (
          <div className="fixed inset-0 z-[1200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100 text-center overflow-hidden"
            >
              {/* Top accent line */}
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-500 to-teal-500" />

              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 shadow-xs">
                <CheckCircle2 size={36} strokeWidth={2.4} />
              </div>

              <h3 className="text-lg font-bold text-slate-900">
                Consent Requests Sent Successfully!
              </h3>

              <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                Opt-in consent requests have been dispatched to <strong>{confirmationData.sentCount}</strong> contacts. As soon as users reply or tap &quot;Yes&quot;, their status will update to <span className="font-semibold text-emerald-600">Opted In</span> and they will be eligible for marketing campaigns.
              </p>

              {confirmationData.failedCount > 0 && (
                <p className="mt-1.5 text-[11px] text-amber-700 bg-amber-50 rounded-lg p-2 border border-amber-200">
                  Notice: {confirmationData.failedCount} messages could not be delivered due to invalid phone numbers or carrier restrictions.
                </p>
              )}

              {/* Countdown timer & progress */}
              <div className="mt-5 rounded-xl bg-slate-50 border border-slate-200/70 p-3">
                <p className="text-xs font-semibold text-slate-700">
                  Redirecting you to Create Campaign in <span className="font-bold text-blue-600">{countdown}s</span>...
                </p>
                <div className="mt-2 w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                  <motion.div
                    className="bg-emerald-500 h-1.5 rounded-full"
                    initial={{ width: '100%' }}
                    animate={{ width: '0%' }}
                    transition={{ duration: 4, ease: 'linear' }}
                  />
                </div>
              </div>

              {/* Action buttons */}
              <div className="mt-5 flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleReturnNow}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                >
                  <span>Go to Create Campaign Now</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageWrapper>
  );
}
