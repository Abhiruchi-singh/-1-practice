import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Braces, RefreshCw, Sparkles, X } from 'lucide-react';
import marketingService from '../../services/marketingService';
import { Skeleton } from '../ui/Skeleton';
import { useLanguage } from '../../i18n';
import {
  getTemplateAttributesErrorMessage,
  isTemplateAttributesSuccess,
  normalizeTemplateAttributeGroups,
  buildAttributePlaceholder,
} from '../../utils/templateAttributes';

const GROUP_LABEL_KEYS = {
  commonly_used_variables: 'varPickerGroupCommon',
  contact: 'varPickerGroupContact',
  payments: 'varPickerGroupPayments',
  shopify: 'varPickerGroupShopify',
  woocommerce: 'varPickerGroupWoo',
};

const GROUP_DISPLAY_ORDER = [
  'commonly_used_variables',
  'contact',
  'payments',
  'shopify',
  'woocommerce',
];

function sortGroupsForDisplay(groups) {
  return [...groups].sort((a, b) => {
    const ai = GROUP_DISPLAY_ORDER.indexOf(a.groupKey);
    const bi = GROUP_DISPLAY_ORDER.indexOf(b.groupKey);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return a.groupLabel.localeCompare(b.groupLabel, undefined, { sensitivity: 'base' });
  });
}

function getGroupLabel(group, ft) {
  const key = GROUP_LABEL_KEYS[group.groupKey];
  return key ? ft(key) : group.groupLabel;
}

/** Short, plain label for non-technical users. */
function getFriendlyAttributeLabel(attr) {
  const desc = String(attr.description || '').trim();
  if (desc && desc.length <= 48 && !desc.includes('_')) return desc;
  const raw = String(attr.attrLabel || attr.attrKey || '').trim();
  return raw
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

function VariablePickerSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      <Skeleton className="h-5 w-40" rounded="md" />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {Array.from({ length: 10 }, (_, i) => (
          <Skeleton key={i} className="h-14 w-full" rounded="xl" />
        ))}
      </div>
    </div>
  );
}

/**
 * @param {{
 *   isOpen: boolean,
 *   target: 'header' | 'body',
 *   onClose: () => void,
 *   onSelect: (attr: { attrKey: string, attrLabel: string, description?: string, groupKey?: string, placeholder: string }) => void,
 * }} props
 */
export default function TemplateVariablePickerModal({ isOpen, target, onClose, onSelect }) {
  const { t } = useLanguage();
  const ft = useCallback((key) => t(`marketing.createTemplateForm.${key}`), [t]);
  const titleId = useId();
  const panelRef = useRef(null);
  const [status, setStatus] = useState('idle');
  const [groups, setGroups] = useState([]);
  const [errorMessage, setErrorMessage] = useState('');

  const sortedGroups = useMemo(() => sortGroupsForDisplay(groups), [groups]);
  const totalVariables = useMemo(
    () => sortedGroups.reduce((sum, g) => sum + g.attributes.length, 0),
    [sortedGroups],
  );

  const loadAttributes = useCallback(async (signal) => {
    setStatus('loading');
    setErrorMessage('');
    try {
      const data = await marketingService.getTemplateAttributes({ signal });
      if (signal?.aborted) return;

      if (!isTemplateAttributesSuccess(data)) {
        setGroups([]);
        setErrorMessage(getTemplateAttributesErrorMessage(data) || ft('varPickerLoadError'));
        setStatus('error');
        return;
      }

      const normalized = normalizeTemplateAttributeGroups(data);
      setGroups(normalized);
      if (!normalized.length) {
        setErrorMessage(ft('varPickerEmpty'));
        setStatus('empty');
        return;
      }
      setStatus('ready');
    } catch (err) {
      if (signal?.aborted) return;
      setGroups([]);
      setErrorMessage(err?.message || ft('varPickerLoadError'));
      setStatus('error');
    }
  }, [ft]);

  useEffect(() => {
    if (!isOpen) {
      setStatus('idle');
      setGroups([]);
      setErrorMessage('');
      return undefined;
    }

    const controller = new AbortController();
    loadAttributes(controller.signal);
    return () => controller.abort();
  }, [isOpen, loadAttributes]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  const handleSelect = (attr) => {
    const token = buildAttributePlaceholder(attr?.attrKey);
    if (!token) return;
    onSelect({ ...attr, placeholder: token });
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="presentation"
        >
          <button
            type="button"
            className="absolute inset-0 bg-[#0f172a]/50 backdrop-blur-[3px]"
            aria-label={ft('varPickerCloseAria')}
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="relative z-[201] flex w-full max-w-3xl max-h-[min(90vh,720px)] flex-col overflow-hidden rounded-2xl border border-[#bfdbfe]/60 bg-white shadow-[0_24px_64px_-12px_rgba(29,78,216,0.28)]"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 border-b border-[#bfdbfe]/50 bg-gradient-to-r from-[#1d4ed8] via-[#2563eb] to-[#1e40af] px-5 py-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white ring-1 ring-white/25">
                      <Braces size={16} strokeWidth={2.25} aria-hidden />
                    </span>
                    <h2 id={titleId} className="text-[16px] font-semibold tracking-tight text-white">
                      {ft('varPickerTitle')}
                    </h2>
                  </div>
                  <p className="text-[12px] leading-relaxed text-[#dbeafe]">
                    {ft('varPickerSubtitle')}
                    {status === 'ready' && totalVariables > 0 ? (
                      <span className="ml-1 font-medium text-white/90">
                        {ft('varPickerAvailable').replace('{count}', String(totalVariables))}
                      </span>
                    ) : null}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="shrink-0 rounded-lg p-1.5 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
                  aria-label={t('common.close')}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
              {status === 'loading' && <VariablePickerSkeleton />}

              {(status === 'error' || status === 'empty') && (
                <div className="flex flex-col items-center gap-4 py-14 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#fef2f2] text-[#dc2626] ring-4 ring-[#fee2e2]">
                    <AlertCircle size={24} />
                  </div>
                  <p className="max-w-md text-[13px] leading-relaxed text-[#667781]">{errorMessage}</p>
                  <button
                    type="button"
                    onClick={() => loadAttributes()}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1d4ed8] px-4 py-2 text-[12px] font-semibold text-white shadow-sm transition-colors hover:bg-[#1e40af]"
                  >
                    <RefreshCw size={14} />
                    {ft('varPickerTryAgain')}
                  </button>
                </div>
              )}

              {status === 'ready' && (
                <div className="space-y-5">
                  {target === 'header' && (
                    <p className="flex items-start gap-2 rounded-xl border border-[#fde68a] bg-gradient-to-r from-[#fffbeb] to-[#fef3c7]/40 px-3 py-2.5 text-[11px] leading-relaxed text-[#92400e]">
                      <Sparkles size={14} className="mt-0.5 shrink-0 text-[#d97706]" aria-hidden />
                      {ft('varPickerHeaderLimit')}
                    </p>
                  )}

                  {sortedGroups.map((group) => {
                    const groupLabel = getGroupLabel(group, ft);
                    return (
                      <section key={group.groupKey} aria-label={groupLabel}>
                        <div className="mb-2.5 flex items-center gap-2">
                          <span className="h-4 w-1 rounded-full bg-[#1d4ed8]" aria-hidden />
                          <h3 className="text-[13px] font-semibold text-[#111b21]">{groupLabel}</h3>
                          <span className="rounded-full bg-[#eff6ff] px-2 py-0.5 text-[10px] font-semibold text-[#1d4ed8]">
                            {group.attributes.length}
                          </span>
                        </div>

                        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {group.attributes.map((attr) => {
                            const token = buildAttributePlaceholder(attr.attrKey);
                            const friendlyLabel = getFriendlyAttributeLabel(attr);
                            return (
                              <li key={`${group.groupKey}-${attr.attrKey}`}>
                                <button
                                  type="button"
                                  onClick={() => handleSelect(attr)}
                                  className="group flex h-full w-full flex-col gap-1 rounded-xl border border-[#e9edef] bg-[#fafbfc] px-3 py-2.5 text-left transition-all hover:border-[#93c5fd] hover:bg-[#eff6ff] hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] focus-visible:ring-offset-1"
                                >
                                  <span className="text-[13px] font-medium text-[#111b21] group-hover:text-[#1e40af]">
                                    {friendlyLabel}
                                  </span>
                                  {token ? (
                                    <code className="w-fit rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#1d4ed8] ring-1 ring-[#bfdbfe] group-hover:bg-[#dbeafe]/50">
                                      {token}
                                    </code>
                                  ) : null}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </section>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="shrink-0 border-t border-[#f0f2f5] bg-[#fafbfc] px-4 py-3 sm:px-5">
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-xl border border-[#e9edef] bg-white py-2.5 text-[12px] font-semibold text-[#667781] transition-colors hover:border-[#93c5fd] hover:bg-[#eff6ff] hover:text-[#1d4ed8]"
              >
                {ft('varPickerCancel')}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
