import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Image as ImageIcon,
  Video,
  FileText,
  Plus,
  Smile,
  Bold,
  Italic,
  Trash2,
  CheckCircle2,
  Info,
  Globe,
  Phone,
  ShoppingBag,
  MessageSquare,
  Search,
  MoreVertical,
  ArrowLeft,
  Loader2,
  FilePlus,
  FolderOpen,
  Wand2,
  ChevronDown,
  Send,
  X,
  Lock,
  HelpCircle,
  ShieldCheck,
  BookOpen,
} from 'lucide-react';
import { useToast } from '../shared/Toast';
import PageWrapper, { ActionBtn } from '../Layout/PageWrapper';
import { useLanguage } from '../../i18n';
import { getAuthItem } from '../../utils/authSessionStorage.js';
import { FOOTER_ADDON_FEATURE } from '../../constants/addonFeatures.js';
import FooterFeatureUpgradeModal from './FooterFeatureUpgradeModal.jsx';
import { usePremiumFeature } from '../../hooks/usePremiumFeature.js';
import PremiumProBadge from '../shared/PremiumProBadge.jsx';
import {
  fileToDataUrl,
  uploadB2bFileDataUrl,
  isB2bUploadSuccess,
  getB2bUploadMessage,
  getB2bUploadedUrl,
} from '../../services/b2bUploadService.js';
import {
  useCreateTemplateTourAutostart,
  startFullCreateTemplateTour,
  createTemplateHelpStep,
  destroyCreateTemplateTour,
  TourHelpButton,
} from '../../tour/index.js';
import TemplateVariablePickerModal from './TemplateVariablePickerModal.jsx';
import { TemplateVariableGuideModal } from './TemplateVariableGuide.jsx';
import MessageBodyField from './MessageBodyField.jsx';
import MediaLibraryModal from './MediaLibraryModal.jsx';
import {
  MESSAGE_VARIABLE_HIGHLIGHT_CLASS,
  isTemplateVariableToken,
} from './messagePlaceholderHighlight.jsx';
import marketingService from '../../services/marketingService.js';
import ComplianceGuidelinesModal, { hasAcknowledgedGuidelines } from './ComplianceGuidelinesModal.jsx';
import { getMarketingBaseUrl } from '../../config/apiEndpoints.js';
import {
  getMetaExampleValueForAttribute,
  isInvalidMetaExampleSample,
} from '../../utils/templateAttributes.js';
import TemplateLibraryPicker from '../Whatsapp/TemplateLibraryPicker.jsx';
import { Modal } from '../ui';

const MARKETING_BASE_URL = getMarketingBaseUrl();

const getMarketingConfig = () => {
  try {
    const userStr = getAuthItem('user');
    if (userStr) {
      const user = JSON.parse(userStr);
      return { token: user.prmoto_access_token || null, userid: user.prmoto_id || null };
    }
  } catch (e) { console.error('Failed to parse user', e); }
  return { token: null, userid: null };
};

const getMarketingHeaders = () => {
  const { token } = getMarketingConfig();
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };
};

const getUserIdFromToken = () => getMarketingConfig().userid;

const PLACEHOLDER_RE = /\{\{(\d+)\}\}/g;
const TEMPLATE_PLACEHOLDER_TOKEN_RE = /\{\{(\d+|[a-z][a-z0-9_]*)\}\}/gi;

/** Placeholders in document order: {{1}}, {{customer_name}}, etc. */
function getTemplatePlaceholdersInOrder(text) {
  const labels = [];
  const re = new RegExp(TEMPLATE_PLACEHOLDER_TOKEN_RE.source, 'gi');
  let m;
  while ((m = re.exec(String(text || ''))) !== null) {
    labels.push(`{{${m[1]}}}`);
  }
  return labels;
}

/** Sorted unique placeholder indices (1-based) from template text, e.g. {{1}}, {{2}}. */
function getPlaceholderIndices(text) {
  const body = String(text || '');
  const nums = new Set();
  let m;
  const re = new RegExp(PLACEHOLDER_RE.source, 'g');
  while ((m = re.exec(body)) !== null) {
    nums.add(parseInt(m[1], 10));
  }
  return [...nums].sort((a, b) => a - b);
}

/** {{1}}, {{2}}, … placeholders for sample values in the editor */
function extractVariablesFromBody(text) {
  return getPlaceholderIndices(text).map((n) => ({ label: `{{${n}}}`, value: '' }));
}

function placeholderInnerKey(label) {
  return String(label || '').match(/\{\{([^}]+)\}\}/)?.[1]?.trim() || '';
}

function removePlaceholderFromText(text, label) {
  const token = String(label || '').trim();
  if (!token) return String(text || '');
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return String(text || '').replace(new RegExp(escaped, 'g'), '');
}

/** Body only: auto-fill Meta-friendly samples; keep user edits when valid. */
function resolveBodyVariableSampleValue(label, previousValue) {
  const attrKey = placeholderInnerKey(label);
  if (previousValue !== undefined) {
    const prev = String(previousValue ?? '').trim();
    if (!prev || !isInvalidMetaExampleSample(prev, attrKey)) return String(previousValue ?? '');
  }
  return getMetaExampleValueForAttribute({ attrKey });
}

/** Sync body variables; auto-fill samples (header stays manual). */
function mergeVariablesFromBody(text, previous) {
  const valueByLabel = new Map();
  (previous || []).forEach((v) => {
    const label = String(v?.label || '').trim();
    if (label) valueByLabel.set(label.toLowerCase(), v?.value ?? '');
  });
  return getTemplatePlaceholdersInOrder(text).map((label) => ({
    label,
    value: resolveBodyVariableSampleValue(label, valueByLabel.get(label.toLowerCase())),
  }));
}

function getVariableSampleValue(variables, labelOrNum) {
  const label =
    typeof labelOrNum === 'number'
      ? `{{${labelOrNum}}}`
      : String(labelOrNum || '').startsWith('{{')
        ? String(labelOrNum)
        : `{{${labelOrNum}}}`;
  const fromLabel = variables?.find((v) => String(v.label).toLowerCase() === label.toLowerCase());
  if (fromLabel) return String(fromLabel.value ?? '').trim();
  if (typeof labelOrNum === 'number') {
    const fromIndex = variables?.[labelOrNum - 1];
    return String(fromIndex?.value ?? '').trim();
  }
  return '';
}

/** Body samples for example.body_text (user value or auto-fill fallback). */
function buildBodySamples(text, variables) {
  return getTemplatePlaceholdersInOrder(text).map((label) => {
    const stored = getVariableSampleValue(variables, label);
    if (stored) return stored;
    return getMetaExampleValueForAttribute({ attrKey: placeholderInnerKey(label) });
  });
}

/** Prmoto API expects example.body_text (ordered samples), same for named {{order_number}} or {{1}}. */
function attachBodyExample(component, text, variables) {
  const placeholders = getTemplatePlaceholdersInOrder(text);
  if (!placeholders.length) return component;
  const samples = buildBodySamples(text, variables);
  if (samples.some((s) => !s)) return component;
  return { ...component, example: { body_text: [samples] } };
}

function getVariableFormattingWarnings(text) {
  const t = String(text || '');
  if (!t) return [];
  const warnings = [];

  const openDouble = (t.match(/\{\{/g) || []).length;
  const closeDouble = (t.match(/\}\}/g) || []).length;
  if (openDouble !== closeDouble) {
    warnings.push('mismatched brackets, ensure every {{ has a matching }} ');
  }

  let hasOrphan = false;
  for (let i = 0; i < t.length; i++) {
    if (t[i] === '{' && t[i - 1] !== '{' && t[i + 1] !== '{') hasOrphan = true;
    if (t[i] === '}' && t[i - 1] !== '}' && t[i + 1] !== '}') hasOrphan = true;
  }
  if (hasOrphan) {
    warnings.push('single bracket detected (variables must use double brackets e.g. {{1}})');
  }

  if (/[a-zA-Z0-9]\{\{/.test(t)) warnings.push('add a space before each variable');
  if (/\}\}[a-zA-Z0-9]/.test(t)) warnings.push('add a space after each variable');
  if (/^\s*\{\{/.test(t) || /\{\{\s*[^}]+\}\}\s*$/i.test(t.trim())) {
    warnings.push('variables cannot be at the very start or end of the text');
  }
  return warnings;
}

function headerHasVariable(text) {
  return getTemplatePlaceholdersInOrder(text).length > 0;
}

function getInvalidHeaderPlaceholders(text) {
  const placeholders = getTemplatePlaceholdersInOrder(text);
  return placeholders.length > 1 ? placeholders.slice(1) : [];
}

function mergeHeaderVariables(text, previous) {
  const placeholders = getTemplatePlaceholdersInOrder(text);
  if (!placeholders.length) return [];
  const label = placeholders[0];
  const prevVal =
    (previous || []).find((v) => String(v.label).toLowerCase() === label.toLowerCase())?.value ?? '';
  return [{ label, value: String(prevVal).trim() }];
}

/** Prmoto API expects example.header_text (single sample array). */
function attachHeaderExample(component, text, headerVariables) {
  const placeholders = getTemplatePlaceholdersInOrder(text);
  if (!placeholders.length) return component;
  const sample = getVariableSampleValue(headerVariables, placeholders[0]);
  if (!sample) return component;
  return { ...component, example: { header_text: [sample] } };
}

function suggestTemplateNameFromLibrary(title) {
  let s = String(title || 'library_template')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  if (!s) s = 'library_template';
  if (/^\d/.test(s)) s = `tpl_${s}`;
  return s.slice(0, 48);
}

/** Meta WhatsApp template button limits (Cloud API). */
const META_BUTTON_LABEL_MAX = 25;
const META_MAX_URL_BUTTONS = 2;
const META_MAX_PHONE_BUTTONS = 1;
const META_MAX_QUICK_REPLY_BUTTONS = 3;

/** GrovIT catalogue CTA — fixed origin; userid from login; mobile via Meta {{1}} suffix. */
const CATALOGUE_BUTTON_ORIGIN = 'https://catalog.grovit.ai';
const CATALOGUE_BUTTON_PATH = '/generic';
/** Meta-friendly sample mobile (E.164 without +) for template approval example URL. */
const CATALOGUE_BUTTON_SAMPLE_MOBILE = '919876543210';
const CATALOGUE_BUTTON_FALLBACK_LABEL = 'View Catalogue';

function buildCatalogueUrlBase(userid) {
  const id = String(userid || '').trim();
  if (!id) return '';
  return `${CATALOGUE_BUTTON_ORIGIN}${CATALOGUE_BUTTON_PATH}?userid=${encodeURIComponent(id)}&mobile=`;
}

function isCataloguePresetButton(btn) {
  return Boolean(btn?.isCataloguePreset);
}

/** Strip to digits only (no +, spaces, dashes). */
function normalizeMetaPhoneNumber(raw) {
  return String(raw || '').replace(/[^\d]/g, '');
}

/** Indian mobile without country code: 6–9 + 9 digits. */
const INDIAN_LOCAL_MOBILE_RE = /^[6-9]\d{9}$/;

/**
 * Meta PHONE_NUMBER button: E.164 without '+' (e.g. 917524807719).
 * - Prepends 91 for 10-digit Indian mobiles
 * - Strips leading 00 / single trunk 0
 */
function formatMetaPhoneForTemplateButton(raw) {
  let digits = normalizeMetaPhoneNumber(raw);
  if (!digits) return '';
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (INDIAN_LOCAL_MOBILE_RE.test(digits)) return `91${digits}`;
  return digits;
}

/** Valid after formatMetaPhoneForTemplateButton — min 11 digits (country code required). */
function isValidMetaPhoneNumber(raw) {
  const digits = formatMetaPhoneForTemplateButton(raw);
  if (!digits || digits.startsWith('0')) return false;
  return digits.length >= 11 && digits.length <= 15 && /^[1-9]\d{10,14}$/.test(digits);
}

/** Resolve formatted Call-button phone from getWhatsappNumbers (strips CR/LF and applies Meta E.164 rules). */
function resolveWhatsappCallButtonPhone(whatsappNumbers, selectedPhoneNoId) {
  const list = Array.isArray(whatsappNumbers) ? whatsappNumbers : [];
  if (list.length === 0) return '';

  const matchById = selectedPhoneNoId
    ? list.find((n) => String(n.phone_no_id) === String(selectedPhoneNoId))
    : null;
  const activeEntry = list.find((n) => String(n.status || 'Y').toUpperCase() === 'Y');
  const source = matchById || activeEntry || list[0];
  const raw = source?.phone_no ?? source?.display_phone_number ?? '';
  return formatMetaPhoneForTemplateButton(raw);
}

function isValidMetaButtonUrl(url) {
  const u = String(url || '').trim();
  return /^https:\/\/.+/i.test(u);
}

/** Meta dynamic URL button: one {{1}} placeholder at the end of the URL only. */
const META_DYNAMIC_URL_SUFFIX = '{{1}}';

function buildDynamicTemplateUrl(urlBase) {
  const base = String(urlBase || '')
    .trim()
    .replace(/\{\{1\}\}/g, '');
  if (!base) return '';
  return `${base}${META_DYNAMIC_URL_SUFFIX}`;
}

function getDynamicUrlBase(templateUrl) {
  return String(templateUrl || '')
    .trim()
    .replace(/\{\{1\}\}$/, '');
}

function isDynamicUrlTemplate(url) {
  const u = String(url || '').trim();
  if (!u.endsWith(META_DYNAMIC_URL_SUFFIX)) return false;
  const prefix = u.slice(0, -META_DYNAMIC_URL_SUFFIX.length);
  return !prefix.includes('{{');
}

function isValidDynamicTemplateUrl(url) {
  if (!isDynamicUrlTemplate(url)) return false;
  return isValidMetaButtonUrl(getDynamicUrlBase(url));
}

function isValidDynamicUrlExample(templateUrl, exampleUrl) {
  const prefix = getDynamicUrlBase(templateUrl);
  const ex = String(exampleUrl || '').trim();
  if (!prefix || !isValidMetaButtonUrl(ex)) return false;
  return ex.startsWith(prefix);
}

function isUrlButtonDynamic(btn) {
  return Boolean(btn?.urlIsDynamic) || isDynamicUrlTemplate(btn?.destination);
}

/**
 * Pre-built catalogue URL button (Meta URL + dynamic {{1}} for mobile).
 * `isCataloguePreset` is UI-only and is never sent to the Meta API.
 */
function buildCatalogueButtonConfig(userid, label) {
  const urlBase = buildCatalogueUrlBase(userid);
  if (!urlBase) return null;

  const destination = buildDynamicTemplateUrl(urlBase);
  const urlExample = `${urlBase}${CATALOGUE_BUTTON_SAMPLE_MOBILE}`;
  if (!isValidDynamicTemplateUrl(destination) || !isValidDynamicUrlExample(destination, urlExample)) {
    return null;
  }

  const buttonLabel = String(label || CATALOGUE_BUTTON_FALLBACK_LABEL).trim().slice(0, META_BUTTON_LABEL_MAX);
  if (!buttonLabel) return null;

  return {
    label: buttonLabel,
    type: 'URL',
    destination,
    urlIsDynamic: true,
    urlExample,
    isCataloguePreset: true,
  };
}

/** Returns i18n key + optional vars, or null if button is ready for Meta. */
function getButtonValidationError(btn, ft) {
  if (!String(btn?.label || '').trim()) {
    return { key: 'buttonLabelRequired' };
  }
  if (btn.type === 'QUICK_REPLY') return null;
  if (btn.type === 'PHONE_NUMBER') {
    if (!isValidMetaPhoneNumber(btn.destination)) return { key: 'invalidPhone' };
    return null;
  }
  if (btn.type === 'URL') {
    const url = String(btn.destination || '').trim();
    if (isUrlButtonDynamic(btn)) {
      if (!isValidDynamicTemplateUrl(url)) return { key: 'invalidDynamicUrl' };
      if (!isValidDynamicUrlExample(url, btn.urlExample)) return { key: 'invalidUrlExample' };
      return null;
    }
    if (!url || !isValidMetaButtonUrl(url) || isDynamicUrlTemplate(url)) {
      return { key: 'invalidUrl' };
    }
    return null;
  }
  return { key: 'incompleteButton' };
}

function buildMetaButtonPayload(btn) {
  if (btn.type === 'URL') {
    const url = String(btn.destination || '').trim();
    const payload = { type: 'URL', text: btn.label.trim(), url };
    if (isUrlButtonDynamic(btn) && String(btn.urlExample || '').trim()) {
      payload.example = [String(btn.urlExample).trim()];
    }
    return payload;
  }
  if (btn.type === 'PHONE_NUMBER') {
    return {
      type: 'PHONE_NUMBER',
      text: btn.label.trim(),
      phone_number: formatMetaPhoneForTemplateButton(btn.destination),
    };
  }
  return { type: 'QUICK_REPLY', text: btn.label.trim() };
}

function countConfiguredButtonsByType(buttons, type) {
  return (buttons || []).filter((b) => b.type === type).length;
}

function configuredButtonsHasCta(buttons) {
  return (buttons || []).some((b) => b.type === 'URL' || b.type === 'PHONE_NUMBER');
}

function configuredButtonsHasQuickReply(buttons) {
  return (buttons || []).some((b) => b.type === 'QUICK_REPLY');
}

/** Meta category for all template create API calls (not exposed in UI). */
const DEFAULT_META_TEMPLATE_CATEGORY = 'MARKETING';

const STATIC_LANGUAGE_SEEDS = [
  { code: 'en_US', label: 'English (US)' },
  { code: 'hi_IN', label: 'Hindi' },
  { code: 'es_ES', label: 'Spanish (Spain)' },
  { code: 'pt_BR', label: 'Portuguese (Brazil)' },
  { code: 'pt_PT', label: 'Portuguese (Portugal)' },
];

function formatLanguageOptionLabel(code, nameFromApi) {
  const codeNorm = String(code || '').trim();
  const apiName = String(nameFromApi || '').trim();
  if (apiName) return apiName;
  const lower = codeNorm.toLowerCase();
  if (lower === 'pt_br') return 'Portuguese (Brazil)';
  if (lower === 'pt_pt') return 'Portuguese (Portugal)';
  if (lower.startsWith('pt_')) return 'Portuguese';
  return codeNorm.replace(/_/g, ' ');
}

function buildTemplateLanguageOptions(apiLanguages) {
  const seen = new Set();
  const out = [];
  const add = (code, label) => {
    const key = String(code || '').trim();
    if (!key || seen.has(key)) return;
    seen.add(key);
    out.push({ code: key, label: formatLanguageOptionLabel(key, label) });
  };
  for (const seed of STATIC_LANGUAGE_SEEDS) add(seed.code, seed.label);
  for (const lan of apiLanguages || []) {
    add(lan.language_code, lan.language);
  }
  return out;
}

function shouldPrefillImageHeader(pre) {
  if (!pre?.templateImage || !String(pre.templateImage).trim()) return false;
  const t = String(pre.templateType || '').toLowerCase();
  if (t === 'image') return true;
  return /^https?:\/\//i.test(String(pre.templateImage).trim());
}

function guessStaticLanguageCode(hintRaw) {
  const h = String(hintRaw || '').trim().toLowerCase().replace(/\s+/g, '_');
  if (!h) return null;
  if (h === 'hindi' || h === 'hi' || h === 'hi_in') return 'hi_IN';
  if (h === 'english' || h === 'en' || h === 'en_us' || h === 'en_gb') return 'en_US';
  if (/^[a-z]{2}_[a-z]{2}$/.test(h)) {
    const [a, b] = h.split('_');
    return `${a}_${b.toUpperCase()}`;
  }
  return null;
}

const VIDEO_MAX_BYTES = 16 * 1024 * 1024;

/** Client-side gate: require .mp4 extension (server must still validate file content). */
function isMp4VideoFile(file) {
  if (!file) return false;
  const name = String(file.name || '').toLowerCase().trim();
  if (!name.endsWith('.mp4') || name.length < 5) return false;
  return true;
}

function isVideoDataUrl(dataUrl) {
  return /^data:video\/mp4(?:;|$)/i.test(String(dataUrl || ''));
}

function clearMediaState(setMediaFile, setMediaUrl) {
  setMediaFile(null);
  setMediaUrl('');
}

function matchLanguageFromList(list, hintRaw) {
  if (!hintRaw || !list?.length) return null;
  const hint = String(hintRaw).trim().toLowerCase();
  const byCode = list.find((l) => String(l.language_code || '').toLowerCase() === hint);
  if (byCode) return byCode.language_code;
  const byName = list.find((l) => String(l.language || '').toLowerCase() === hint);
  if (byName) return byName.language_code;
  if (hint === 'english' || hint === 'en') {
    const en = list.find((l) => String(l.language_code || '').toLowerCase().startsWith('en'));
    return en?.language_code ?? null;
  }
  if (hint === 'hindi' || hint === 'hi') {
    const hi = list.find((l) => String(l.language_code || '').toLowerCase().startsWith('hi'));
    return hi?.language_code ?? null;
  }
  return null;
}

/** Legacy default copy — treated as empty so the real placeholder can show. */
const LEGACY_DEFAULT_MESSAGE_BODY = 'The main content of your message.';

const DEFAULT_FOOTER_TEXT = 'Powered By GrovIT';

const MIN_TEMPLATE_NAME_LENGTH = 3;

/** Focus ring on a single field (not the whole FormSection). */
const FLOW_FIELD_HIGHLIGHT_CLASS =
  'border-2 border-[#1d4ed8] bg-[#f8fbff] shadow-[0_0_0_4px_rgba(29,78,216,0.35)]';

const MESSAGE_BODY_EMOJIS = [
  '😀', '😃', '😄', '😁', '😅', '😂', '🤣', '😊', '😇', '🙂', '😉', '😌', '😍', '🥰', '😘', '😗',
  '😋', '😛', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🤩', '🥳', '😏', '😒', '😞', '😔', '😟', '😕',
  '😢', '😭', '😤', '😠', '🤬', '👍', '👎', '👊', '✊', '🤞', '✌️', '👌', '📍', '🔥', '✅', '❌',
  '⚠️', '🚀', '🎁', '📱', '🏠', '💼', '📊', '🔔', '📅', '✨',
];

/** Formatting controls shown in the message body section header. */
function MessageBodyToolbar({
  emojiPickerRef,
  showEmojiPicker,
  onToggleEmojiPicker,
  onInsertEmoji,
  onBold,
  onItalic,
  onAddVariable,
  onOpenVariableGuide,
  ft,
}) {
  return (
    <div
      className="flex items-center gap-0.5 shrink-0"
      role="toolbar"
      aria-label="Message formatting"
    >
      <div className="relative" ref={emojiPickerRef}>
        <button
          type="button"
          onClick={onToggleEmojiPicker}
          aria-expanded={showEmojiPicker}
          aria-label="Insert emoji"
          className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
            showEmojiPicker ? 'bg-[#1d4ed8] text-white' : 'text-[#1e40af] hover:bg-[#dbeafe]'
          }`}
        >
          <Smile size={15} />
        </button>
        <AnimatePresence>
          {showEmojiPicker && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.96 }}
              className="absolute right-0 top-full z-50 mt-1 grid w-60 grid-cols-7 gap-1 rounded-xl border border-[#bfdbfe] bg-white p-2.5 shadow-xl"
            >
              {MESSAGE_BODY_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => onInsertEmoji(emoji)}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-base transition-colors hover:bg-[#eff6ff]"
                >
                  {emoji}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <span className="mx-0.5 h-4 w-px bg-[#bfdbfe]" aria-hidden />
      <button
        type="button"
        onClick={onBold}
        aria-label="Bold"
        className="flex h-7 w-7 items-center justify-center rounded-md font-bold text-[#1e40af] transition-colors hover:bg-[#dbeafe]"
      >
        <Bold size={15} />
      </button>
      <button
        type="button"
        onClick={onItalic}
        aria-label="Italic"
        className="flex h-7 w-7 items-center justify-center rounded-md italic text-[#1e40af] transition-colors hover:bg-[#dbeafe]"
      >
        <Italic size={15} />
      </button>
      <button
        type="button"
        onClick={onOpenVariableGuide}
        className="ml-1 inline-flex items-center gap-1 rounded-md border border-[#bfdbfe] bg-white px-2 py-1 text-[10px] font-semibold text-[#1d4ed8] transition-colors hover:bg-[#eff6ff]"
        aria-label={ft('howToUseVariable')}
      >
        <HelpCircle size={13} className="shrink-0" />
        <span className="max-w-[9.5rem] leading-tight sm:max-w-none">{ft('howToUseVariable')}</span>
      </button>
      <button
        type="button"
        onClick={onAddVariable}
        className="rounded-md bg-[#1d4ed8] px-2.5 py-1 text-[10px] font-semibold text-white shadow-sm transition-colors hover:bg-[#1e40af]"
      >
        {ft('addVariable')}
      </button>
    </div>
  );
}

/** Compact collapsible block for single-page create template form. */
function FormSection({
  title,
  titleSuffix,
  subtitle,
  summary,
  tourStepKey,
  expanded = true,
  onToggle,
  collapsible = true,
  variant = 'default',
  requiredMark = false,
  headerToolbar,
  headerActions,
  contentClassName = '',
  dataTour,
  children,
}) {
  const isFeatured = variant === 'featured';
  const isOpen = collapsible ? expanded : true;

  const sectionClass = isFeatured
    ? 'bg-white rounded-xl border-2 border-[#1d4ed8] overflow-hidden shadow-[0_4px_20px_-6px_rgba(29,78,216,0.28)]'
    : 'bg-white rounded-xl border border-[#e9edef] overflow-hidden';

  const headerClass = isFeatured
    ? 'flex flex-wrap items-center gap-x-2 gap-y-1.5 px-2.5 py-2 border-b border-[#bfdbfe] bg-gradient-to-r from-[#eff6ff] via-[#f8fbff] to-white'
    : 'flex flex-wrap items-center gap-x-2 gap-y-1.5 px-2.5 py-1.5 border-b border-[#f0f2f5] bg-[#fafbfc]';

  const titleClass = isFeatured
    ? 'text-[13px] font-semibold text-[#1e40af] truncate'
    : 'text-[12px] font-semibold text-[#111b21] truncate';

  const contentPad = isFeatured ? 'p-3 pt-2' : 'p-2.5';

  return (
    <section className={sectionClass} data-tour={dataTour}>
      <div className={headerClass}>
        {collapsible ? (
          <button
            type="button"
            onClick={onToggle}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#667781] hover:bg-[#f0f2f5] hover:text-[#111b21] transition-colors"
            aria-expanded={expanded}
            aria-label={expanded ? `Collapse ${title}` : `Expand ${title}`}
          >
            <ChevronDown size={15} className={`transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`} />
          </button>
        ) : null}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className={`${titleClass} flex min-w-0 items-baseline gap-1`}>
              <span className="truncate">{title}</span>
              {titleSuffix ? (
                <span
                  className={`shrink-0 font-normal ${
                    isFeatured ? 'text-[11px] text-[#3b82f6]' : 'text-[11px] text-[#667781]'
                  }`}
                >
                  {titleSuffix}
                </span>
              ) : null}
              {requiredMark ? <span className="shrink-0 text-[#1d4ed8]">*</span> : null}
            </h3>
            {tourStepKey ? <TourHelpButton stepKey={tourStepKey} /> : null}
            {!isOpen && summary ? (
              <span className="text-[10px] text-[#667781] truncate">· {summary}</span>
            ) : null}
          </div>
          {isOpen && subtitle ? (
            <p
              className={`leading-snug mt-0.5 ${
                isFeatured ? 'text-[10px] text-[#3b82f6]' : 'text-[10px] text-[#667781]'
              }`}
            >
              {subtitle}
            </p>
          ) : null}
        </div>
        {headerToolbar}
        {headerActions}
      </div>
      {collapsible ? (
        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.div
              key="content"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="overflow-hidden"
            >
                <div className={`${contentPad} ${contentClassName}`}>{children}</div>
            </motion.div>
          )}
        </AnimatePresence>
      ) : isOpen ? (
        <div className={`${contentPad} ${contentClassName}`}>{children}</div>
      ) : null}
    </section>
  );
}


/** Floating Send pill — tip + progress dots; Send for approval when name and body are ready. */
function TemplateFloatingNav({
  flowStep,
  steps,
  onSubmit,
  onShowTip,
  isSubmitting,
  sendEnabled,
  hint,
  ft,
}) {
  const pillRef = useRef(null);
  const dragState = useRef({ dragging: false, startX: 0, startLeft: 0 });
  const [offsetX, setOffsetX] = useState(0);

  const handlePointerDown = (e) => {
    if (e.target.closest('button')) return;
    dragState.current = { dragging: true, startX: e.clientX, startLeft: offsetX };
    pillRef.current?.setPointerCapture(e.pointerId);
  };
  const handlePointerMove = (e) => {
    if (!dragState.current.dragging) return;
    const delta = e.clientX - dragState.current.startX;
    const parent = pillRef.current?.parentElement;
    const pill = pillRef.current;
    if (!parent || !pill) return;
    const maxShift = (parent.offsetWidth - pill.offsetWidth) / 2;
    setOffsetX(Math.max(-maxShift, Math.min(maxShift, dragState.current.startLeft + delta)));
  };
  const handlePointerUp = () => {
    dragState.current.dragging = false;
  };

  return (
    <div
      ref={pillRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className="absolute bottom-5 left-1/2 z-30 flex flex-col items-center gap-1.5 select-none touch-none cursor-grab active:cursor-grabbing animate-in slide-in-from-bottom-4 duration-500"
      style={{ transform: `translateX(calc(-50% + ${offsetX}px))` }}
    >
      {!sendEnabled && hint ? (
        <div className="max-w-[min(92vw,22rem)] px-3 py-1.5 rounded-full bg-[#dcfce7] border border-[#86efac] shadow-sm animate-in fade-in duration-300">
          <p className="text-[10px] font-semibold text-[#166534] text-center leading-snug">{hint}</p>
        </div>
      ) : null}

      <div className="flex items-center gap-1 rounded-full bg-[#111b21] px-1.5 py-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
        {onShowTip ? (
          <button
            type="button"
            onClick={onShowTip}
            className="flex items-center gap-1 rounded-full border border-amber-400/40 bg-gradient-to-r from-amber-500/25 to-amber-400/15 px-3 py-2 text-[11px] font-semibold text-amber-100 transition-all hover:from-amber-500/35 hover:to-amber-400/25 hover:text-white"
            title={ft('floatingTip')}
          >
            <Wand2 size={14} className="shrink-0" aria-hidden />
            {ft('floatingTip')}
          </button>
        ) : null}

        <div className="flex items-center gap-1.5 px-2.5">
          {steps.map((step) => (
            <div
              key={step.id}
              className={`rounded-full transition-all duration-300 ${
                flowStep === step.id
                  ? 'w-5 h-2 bg-white'
                  : flowStep > step.id
                    ? 'w-2 h-2 bg-[#1d4ed8]'
                    : 'w-2 h-2 bg-white/25'
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={onSubmit}
          disabled={!sendEnabled || isSubmitting}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-[11px] font-bold transition-all duration-500 ${
            sendEnabled && !isSubmitting
              ? 'bg-[#1d4ed8] hover:bg-[#2563eb] text-white'
              : 'bg-white/10 text-white/30 cursor-not-allowed'
          }`}
          style={
            sendEnabled && !isSubmitting
              ? {
                  boxShadow: '0 0 16px rgba(29,78,216,0.55), 0 0 40px rgba(29,78,216,0.2)',
                  animation: 'floatGlow 2s ease-in-out 3',
                }
              : undefined
          }
        >
          {isSubmitting ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
          {isSubmitting ? ft('floatingSending') : ft('floatingSend')}
        </button>
      </div>
    </div>
  );
}

const CreateTemplate = () => {
  const { t, language } = useLanguage();
  const ft = useCallback(
    (key, vars) => {
      let text = t(`marketing.createTemplateForm.${key}`);
      if (vars && typeof text === 'string') {
        Object.entries(vars).forEach(([k, v]) => {
          text = text.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), String(v));
        });
      }
      return text;
    },
    [t],
  );
  const templateFlowSteps = useMemo(
    () => [
      { id: 1, title: ft('stepName') },
      { id: 2, title: ft('stepMessage') },
    ],
    [ft],
  );
  const navigate = useNavigate();
  const location = useLocation();
  const editTemplateId = useMemo(() => new URLSearchParams(location.search).get('edit'), [location.search]);
  const toast = useToast();
  const messageBodyRef = useRef(null);
  const headerTextRef = useRef(null);
  const emojiPickerRef = useRef(null);
  const libraryPrefillApplied = useRef(false);
  const libraryLangFromApiApplied = useRef(false);
  const topSectionRef = useRef(null);
  const messageSectionRef = useRef(null);
  const messageBodySectionRef = useRef(null);
  const optionsSectionRef = useRef(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showComplianceGuidelines, setShowComplianceGuidelines] = useState(false);
  const [complianceGuidelines, setComplianceGuidelines] = useState([]);
  const initialPurpose = location.state?.preselectPurpose || 'MARKETING';
  const isInitialConsent = initialPurpose === 'CONSENT';

  const [formData, setFormData] = useState({
    headerType:      'NONE',
    headerText:      '',
    messageBody:     isInitialConsent
      ? "Hi {{1}}, we'd love to send you updates, discounts, and notifications from our brand on WhatsApp. Do you agree to receive messages from us?"
      : '',
    footerText:      DEFAULT_FOOTER_TEXT,
    templateName:    isInitialConsent ? 'optin_consent_request' : '',
    language:        'en_US',
    category:        isInitialConsent ? 'UTILITY' : 'MARKETING',
    purpose:         initialPurpose,
    selectedAccount: '',
  });
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showLibraryPicker, setShowLibraryPicker] = useState(false);
  const [showFooterUpgradeModal, setShowFooterUpgradeModal] = useState(false);
  const footerPremium = usePremiumFeature(FOOTER_ADDON_FEATURE, { toast });
  const canCustomizeFooter = footerPremium.isUnlocked;
  const [includeMarketingOptOut, setIncludeMarketingOptOut] = useState(false);
  const [activeButtonType, setActiveButtonType]   = useState(isInitialConsent ? 'quick_reply' : 'cta');
  const [configuredButtons, setConfiguredButtons] = useState(
    isInitialConsent
      ? [
          { label: 'Yes, I agree', type: 'QUICK_REPLY', destination: '' },
          { label: 'Stop', type: 'QUICK_REPLY', destination: '' },
        ]
      : []
  );
  const MAX_BUTTONS = 3;
  const [variables, setVariables] = useState(isInitialConsent ? ['1'] : []);
  const [headerVariables, setHeaderVariables] = useState([]);
  const [mediaFile, setMediaFile]   = useState(null);
  const [mediaUrl, setMediaUrl]     = useState('');
  const [isLibraryModalOpen, setIsLibraryModalOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [languagesList, setLanguagesList]     = useState([]);
  const [whatsappNumbers, setWhatsappNumbers] = useState([]);
  const [variablePickerTarget, setVariablePickerTarget] = useState(null);
  const [showVariableGuide, setShowVariableGuide] = useState(false);
  const [sectionOpen, setSectionOpen] = useState({
    footer: false,
    buttons: isInitialConsent,
  });

  const hasCataloguePresetButton = useMemo(
    () => configuredButtons.some(isCataloguePresetButton),
    [configuredButtons],
  );

  const headerTypeOptions = useMemo(
    () => [
      { id: 'NONE', label: ft('headerNone') },
      { id: 'TEXT', label: ft('headerText') },
      { id: 'IMAGE', label: ft('headerImage') },
      { id: 'VIDEO', label: ft('headerVideo') },
      { id: 'DOCUMENT', label: ft('headerDocument') },
    ],
    [ft],
  );
  const toggleSection = (key) => {
    setSectionOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Task #43: ?edit=<templateId> — prefill the form from an existing template
  // (resubmit flow for REJECTED templates). Buttons/media are not prefilled —
  // Meta needs them re-supplied; the banner tells the user to verify.
  useEffect(() => {
    if (!editTemplateId) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const res = await marketingService.fetchTemplatesList();
        const list = [res?.templates, res?.response, res?.data, res, res?.response?.data].find(Array.isArray) || [];
        const tmpl = list.find((t) => String(t.id || t.templateId || t.template_id) === String(editTemplateId));
        if (!tmpl) console.warn(`Edit-prefill: template ${editTemplateId} not found in list (${list.length} items)`);
        if (!tmpl || cancelled) return;
        const comps = Array.isArray(tmpl.components) ? tmpl.components : [];
        const body = comps.find((c) => String(c.type || '').toUpperCase() === 'BODY');
        const header = comps.find((c) => String(c.type || '').toUpperCase() === 'HEADER');
        const footer = comps.find((c) => String(c.type || '').toUpperCase() === 'FOOTER');
        const headerFmt = String(header?.format || '').toUpperCase();
        setFormData((p) => ({
          ...p,
          templateName: tmpl.name || p.templateName,
          language: tmpl.language || p.language,
          category: tmpl.category || p.category,
          messageBody: body?.text || p.messageBody,
          footerText: footer?.text || p.footerText,
          headerType: headerFmt === 'TEXT' ? 'TEXT' : ['IMAGE', 'VIDEO', 'DOCUMENT'].includes(headerFmt) ? headerFmt : 'NONE',
          headerText: headerFmt === 'TEXT' ? (header?.text || '') : p.headerText,
        }));
      } catch (e) {
        console.warn('Edit-prefill fetch failed:', e);
      }
    })();
    return () => { cancelled = true; };
  }, [editTemplateId]);

  const languageOptions = useMemo(
    () => buildTemplateLanguageOptions(languagesList),
    [languagesList],
  );

  useCreateTemplateTourAutostart(() => {}, t, language, !showComplianceGuidelines);

  useEffect(() => {
    if (!hasAcknowledgedGuidelines()) {
      setShowComplianceGuidelines(true);
    }
    const fetchGuidelines = async () => {
      try {
        const res = await fetch('https://uat-api.grovit.ai/api/marketing/whatsapp/v1/complianceGuidelines');
        const data = await res.json();
        if (data?.responseCode === '00' && Array.isArray(data?.data)) {
          setComplianceGuidelines(data.data);
        }
      } catch (e) {
        console.error('Failed to fetch compliance guidelines', e);
      }
    };
    fetchGuidelines();
  }, []);

  useEffect(() => {
    destroyCreateTemplateTour();
  }, [language]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [langRes, numRes] = await Promise.all([
          fetch(`${MARKETING_BASE_URL}/v1.0/getLanguages`, {
            method: 'POST', headers: getMarketingHeaders(),
            body: JSON.stringify({ userid: getUserIdFromToken(), secret: 'N' }),
          }),
          fetch(`${MARKETING_BASE_URL}/v1.0/getWhatsappNumbers`, {
            method: 'POST', headers: getMarketingHeaders(),
            body: JSON.stringify({ userid: getUserIdFromToken() }),
          }),
        ]);
        const langData = await langRes.json();
        const numData  = await numRes.json();
        if (langData?.responseCode === '00') setLanguagesList(langData.data);
        if (numData?.responseCode === '00') {
          const numbers = numData.response || numData.data || [];
          const list = Array.isArray(numbers) ? numbers : [];
          setWhatsappNumbers(list);
          if (list.length > 0) {
            setFormData((p) => ({ ...p, selectedAccount: list[0].phone_no_id }));
          }
        }
      } catch (err) { console.error('Failed to fetch initial data:', err); }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (whatsappNumbers.length === 0) return;
    const defaultPhone = resolveWhatsappCallButtonPhone(whatsappNumbers, formData.selectedAccount);
    if (!defaultPhone) return;
    setConfiguredButtons((buttons) => {
      let changed = false;
      const next = buttons.map((btn) => {
        if (btn.type !== 'PHONE_NUMBER' || String(btn.destination || '').trim()) return btn;
        changed = true;
        return { ...btn, destination: defaultPhone };
      });
      return changed ? next : buttons;
    });
  }, [whatsappNumbers, formData.selectedAccount]);

  // Ensure any cached button with 'Stop promotions' is immediately migrated to 'Stop'
  useEffect(() => {
    if (configuredButtons.some((b) => b.label?.trim().toLowerCase() === 'stop promotions')) {
      setConfiguredButtons((prev) =>
        prev.map((b) =>
          b.label?.trim().toLowerCase() === 'stop promotions'
            ? { ...b, label: 'Stop', isOptOut: true }
            : b
        )
      );
    }
  }, [configuredButtons]);

  useEffect(() => {
    const pre = location.state?.prefillFromLibrary;
    if (!pre || libraryPrefillApplied.current) return;
    libraryPrefillApplied.current = true;

    const body = String(pre.body || '').trim();
    const useImage = shouldPrefillImageHeader(pre);

    setFormData((p) => ({
      ...p,
      messageBody: body || p.messageBody,
      templateName: suggestTemplateNameFromLibrary(pre.title),
      category: DEFAULT_META_TEMPLATE_CATEGORY,
      purpose: DEFAULT_META_TEMPLATE_CATEGORY,
      language: guessStaticLanguageCode(pre.language) || p.language,
      ...(useImage ? { headerType: 'IMAGE', headerText: '' } : {}),
    }));

    const vars = extractVariablesFromBody(body);
    if (vars.length) setVariables(vars);

    if (useImage) {
      setMediaUrl(String(pre.templateImage).trim());
      setMediaFile(null);
    }
  }, [location.state]);

  useEffect(() => {
    const pre = location.state?.prefillFromLibrary;
    if (!pre?.language || languagesList.length === 0 || libraryLangFromApiApplied.current) return;
    const code = matchLanguageFromList(languagesList, pre.language);
    if (code) {
      libraryLangFromApiApplied.current = true;
      setFormData((p) => ({ ...p, language: code }));
    }
  }, [location.state, languagesList]);

  const handleMediaUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const headerType = formData.headerType;
    if (!['IMAGE', 'VIDEO', 'DOCUMENT'].includes(headerType)) return;

    if (headerType === 'VIDEO') {
      if (!isMp4VideoFile(file)) {
        toast.error('Only .mp4 video files are allowed.');
        if (event.target) event.target.value = '';
        return;
      }
      if (file.size > VIDEO_MAX_BYTES) {
        toast.error('Video must be 16MB or smaller.');
        if (event.target) event.target.value = '';
        return;
      }
    }

    setIsUploading(true);
    try {
      let fileDataUrl = await fileToDataUrl(file);

      if (headerType === 'DOCUMENT' && !fileDataUrl.startsWith('data:application/pdf')) {
         // Force application/pdf mime type if the browser provided something generic like octet-stream
         fileDataUrl = fileDataUrl.replace(/^data:([^;]+)?(;?base64,)/, 'data:application/pdf$2');
      }
      
      if (headerType === 'VIDEO') {
         // Force video/mp4 mime type if the browser provided something else (like video/quicktime) for a valid .mp4 file
         fileDataUrl = fileDataUrl.replace(/^data:([^;]+)?(;?base64,)/, 'data:video/mp4$2');
      }

      if (headerType === 'VIDEO' && !isVideoDataUrl(fileDataUrl)) {
        toast.error('Invalid video format. Please upload a valid .mp4 file.');
        return;
      }

      const fileType =
        headerType === 'DOCUMENT' ? 'pdf' : headerType === 'VIDEO' ? 'video' : 'image';
      const result = await uploadB2bFileDataUrl(fileDataUrl, fileType);
      if (!isB2bUploadSuccess(result)) {
        toast.error(getB2bUploadMessage(result.data) || 'Failed to upload media.');
        return;
      }
      const uploadedUrl = getB2bUploadedUrl(result.data);
      if (!uploadedUrl) {
        toast.error('Upload succeeded but no file URL was returned.');
        return;
      }
      setMediaFile(file);
      setMediaUrl(uploadedUrl);
      toast.success('Media uploaded successfully!');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error?.message || 'Network error during upload.');
    } finally {
      setIsUploading(false);
      if (event.target) event.target.value = '';
    }
  };

  const handleHeaderTypeChange = (nextType) => {
    const mediaTypes = ['IMAGE', 'VIDEO', 'DOCUMENT'];
    const prevType = formData.headerType;
    if (prevType !== nextType && (mediaTypes.includes(prevType) || mediaTypes.includes(nextType))) {
      clearMediaState(setMediaFile, setMediaUrl);
    }
    setFormData((p) => ({
      ...p,
      headerType: nextType,
      headerText: nextType === 'TEXT' ? p.headerText : '',
    }));
    if (nextType !== 'TEXT') setHeaderVariables([]);
  };

  const insertEmoji = (emoji) => {
    const textarea = messageBodyRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end   = textarea.selectionEnd;
    const text  = formData.messageBody;
    const newText = text.substring(0, start) + emoji + text.substring(end);
    setFormData((p) => ({ ...p, messageBody: newText }));
    setShowEmojiPicker(false);
    setTimeout(() => { textarea.focus(); const np = start + emoji.length; textarea.setSelectionRange(np, np); }, 0);
  };

  useEffect(() => {
    const handler = (e) => { if (emojiPickerRef.current && !emojiPickerRef.current.contains(e.target)) setShowEmojiPicker(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    setVariables((prev) => mergeVariablesFromBody(formData.messageBody, prev));
  }, [formData.messageBody]);

  useEffect(() => {
    if (formData.headerType !== 'TEXT') {
      setHeaderVariables([]);
      return;
    }
    setHeaderVariables((prev) => mergeHeaderVariables(formData.headerText, prev));
  }, [formData.headerType, formData.headerText]);

  const openVariablePicker = (target) => {
    if (target === 'header') return;
    setVariablePickerTarget(target);
  };

  const insertTemplatePlaceholder = (target, placeholder) => {
    const token = String(placeholder || '').trim();
    if (!token) return;

    if (target === 'header') return;

    const textarea = messageBodyRef.current;
    const text = formData.messageBody || '';
    const start = textarea?.selectionStart ?? text.length;
    const end = textarea?.selectionEnd ?? start;
    const newText = text.substring(0, start) + token + text.substring(end);
    setFormData((p) => ({ ...p, messageBody: newText }));
    setTimeout(() => {
      if (!textarea) return;
      textarea.focus();
      const nextPos = start + token.length;
      textarea.setSelectionRange(nextPos, nextPos);
    }, 0);
  };

  const handleVariableAttributeSelect = (attr) => {
    const target = variablePickerTarget;
    if (!target || !attr?.placeholder) return;
    insertTemplatePlaceholder(target, attr.placeholder);
  };

  const applyFormatting = (tag) => {
    const textarea = messageBodyRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end   = textarea.selectionEnd;
    const text  = formData.messageBody;
    const selectedText = text.substring(start, end);
    const replacement = `${tag}${selectedText}${tag}`;
    const newText = text.substring(0, start) + replacement + text.substring(end);
    setFormData((p) => ({ ...p, messageBody: newText }));
    setTimeout(() => {
      textarea.focus();
      const np = start + tag.length + selectedText.length + tag.length;
      textarea.setSelectionRange(np, np);
    }, 0);
  };

  const addNewButton = (ctaSubType = 'URL') => {
    if (activeButtonType === 'quick_reply') {
      if (configuredButtons.length >= META_MAX_QUICK_REPLY_BUTTONS) return;
      setConfiguredButtons([
        ...configuredButtons,
        { label: '', type: 'QUICK_REPLY', destination: '' },
      ]);
      return;
    }

    const urlCount = countConfiguredButtonsByType(configuredButtons, 'URL');
    const phoneCount = countConfiguredButtonsByType(configuredButtons, 'PHONE_NUMBER');
    if (ctaSubType === 'URL' || ctaSubType === 'CATALOGUE') {
      if (urlCount >= META_MAX_URL_BUTTONS) {
        toast.warning(ft('maxUrlButtons'));
        return;
      }
    } else if (ctaSubType === 'PHONE_NUMBER') {
      if (phoneCount >= META_MAX_PHONE_BUTTONS) {
        toast.warning(ft('maxCallButtons'));
        return;
      }
    }
    if (configuredButtons.length >= MAX_BUTTONS) return;

    if (ctaSubType === 'CATALOGUE') {
      if (configuredButtons.some(isCataloguePresetButton)) {
        toast.warning(ft('catalogueButtonAlreadyAdded'));
        return;
      }
      const catalogueBtn = buildCatalogueButtonConfig(getUserIdFromToken(), ft('defaultCatalogueButtonText'));
      if (!catalogueBtn) {
        toast.error(ft('catalogueButtonMissingUserid'));
        return;
      }
      setConfiguredButtons([...configuredButtons, catalogueBtn]);
      return;
    }

    const newButton =
      ctaSubType === 'PHONE_NUMBER'
        ? {
            label: ft('defaultCallButtonText'),
            type: 'PHONE_NUMBER',
            destination: resolveWhatsappCallButtonPhone(whatsappNumbers, formData.selectedAccount),
          }
        : { label: '', type: 'URL', destination: '', urlIsDynamic: false, urlExample: '' };
    setConfiguredButtons([...configuredButtons, newButton]);
  };

  const updateButton = (index, field, value) => {
    const updated = [...configuredButtons];
    if (!updated[index]) return;

    if (isCataloguePresetButton(updated[index])) return;

    if (field === 'urlIsDynamic') {
      const useDynamic = Boolean(value);
      updated[index].urlIsDynamic = useDynamic;
      if (useDynamic) {
        const base = getDynamicUrlBase(updated[index].destination);
        updated[index].destination = base ? buildDynamicTemplateUrl(base) : '';
      } else {
        updated[index].destination = getDynamicUrlBase(updated[index].destination);
        updated[index].urlExample = '';
      }
      setConfiguredButtons(updated);
      return;
    }

    if (field === 'destination' && updated[index].type === 'PHONE_NUMBER') {
      updated[index][field] = normalizeMetaPhoneNumber(value);
    } else if (field === 'destination' && updated[index].type === 'URL' && updated[index].urlIsDynamic) {
      const base = String(value).replace(/\{\{1\}\}/g, '').trim();
      updated[index].destination = base ? buildDynamicTemplateUrl(base) : '';
    } else {
      updated[index][field] = value;
    }
    setConfiguredButtons(updated);
  };

  const trySetActiveButtonType = (nextType) => {
    if (nextType === activeButtonType) return;
    if (nextType === 'quick_reply' && configuredButtonsHasCta(configuredButtons)) {
      toast.warning(ft('clearCtaBeforeQuickReply'));
      return;
    }
    if (nextType === 'cta' && configuredButtonsHasQuickReply(configuredButtons)) {
      toast.warning(ft('clearQuickReplyBeforeCta'));
      return;
    }
    setActiveButtonType(nextType);
  };

  const handleToggleMarketingOptOut = (enable) => {
    if (enable) {
      if (configuredButtonsHasCta(configuredButtons)) {
        toast.warning(ft('optOutRequiresQuickReply'));
        return;
      }
      if (configuredButtons.length >= MAX_BUTTONS) {
        toast.warning(ft('maxButtonsReachedForOptOut', { max: MAX_BUTTONS }));
        return;
      }
      setIncludeMarketingOptOut(true);
      setActiveButtonType('quick_reply');
      setConfiguredButtons((prev) => {
        const withoutOptOut = prev.filter(
          (b) => !b.isOptOut && !['stop', 'stop promotions'].includes(b.label?.trim().toLowerCase())
        );
        return [...withoutOptOut, { label: 'Stop', type: 'QUICK_REPLY', destination: '', isOptOut: true }];
      });
      setSectionOpen((prev) => ({ ...prev, buttons: true }));
    } else {
      setIncludeMarketingOptOut(false);
      setConfiguredButtons((prev) => prev.filter((b) => !b.isOptOut && !['stop', 'stop promotions'].includes(b.label?.trim().toLowerCase())));
    }
  };

  const removeButton = (index) => {
    const removing = configuredButtons[index];
    const nextButtons = configuredButtons.filter((_, i) => i !== index);
    setConfiguredButtons(nextButtons);
    if (removing?.isOptOut || ['stop', 'stop promotions'].includes(removing?.label?.trim().toLowerCase())) {
      const stillHasOptOut = nextButtons.some((b) => b.isOptOut || ['stop', 'stop promotions'].includes(b.label?.trim().toLowerCase()));
      if (!stillHasOptOut) setIncludeMarketingOptOut(false);
    }
  };

  const handleCategoryChange = (newPurpose) => {
    if (newPurpose !== 'MARKETING' && includeMarketingOptOut) {
      setIncludeMarketingOptOut(false);
      setConfiguredButtons((prev) => prev.filter((b) => !b.isOptOut && !['stop', 'stop promotions'].includes(b.label?.trim().toLowerCase())));
    }
    if (newPurpose === 'CONSENT') {
      const defaultConsentBody = formData.messageBody?.trim()
        ? formData.messageBody
        : "Hi {{1}}, we'd love to send you updates, discounts, and notifications from our brand on WhatsApp. Do you agree to receive messages from us?";

      setFormData((prev) => ({
        ...prev,
        purpose: 'CONSENT',
        category: 'UTILITY',
        messageBody: defaultConsentBody,
        templateName: prev.templateName || 'optin_consent_request',
      }));

      setActiveButtonType('quick_reply');
      setConfiguredButtons([
        { label: 'Yes, I agree', type: 'QUICK_REPLY', destination: '' },
        { label: 'Stop', type: 'QUICK_REPLY', destination: '' },
      ]);
      setSectionOpen((prev) => ({ ...prev, buttons: true }));

      const extracted = extractVariablesFromBody(defaultConsentBody);
      if (extracted.length) setVariables(extracted);

      toast.info('Consent Template: Category set to UTILITY with pre-filled "Yes, I agree" & "Stop" buttons (editable).', { icon: '🛡️' });
    } else {
      setFormData((prev) => ({
        ...prev,
        purpose: newPurpose,
        category: newPurpose,
      }));
    }
  };

  const renderMessageContent = (text) => {
    if (!text) return null;
    const formatBasicText = (content) => {
      if (typeof content !== 'string') return content;
      let parts = content.split(/(\*[^*]+\*)/g).map((s, i) => {
        if (s.startsWith('*') && s.endsWith('*')) return <strong key={`b-${i}`} className="font-bold">{s.slice(1, -1)}</strong>;
        return s;
      });
      return parts.flatMap((part, i) => {
        if (typeof part !== 'string') return part;
        return part.split(/(_[^_]+_)/g).map((s, j) => {
          if (s.startsWith('_') && s.endsWith('_')) return <em key={`i-${i}-${j}`} className="italic">{s.slice(1, -1)}</em>;
          return s;
        });
      });
    };
    const parts = text.split(/(\{\{\d+\}\}|\{\{[a-z][a-z0-9_]*\}\})/gi);
    return parts.flatMap((part, index) => {
      if (isTemplateVariableToken(part)) {
        const sample = getVariableSampleValue(variables, part);
        return [
          <span
            key={`v-${index}`}
            className={`${MESSAGE_VARIABLE_HIGHLIGHT_CLASS} text-[10px]`}
            title={sample ? `Variable: ${part} | Sample: ${sample}` : `Variable: ${part}`}
          >
            {sample ? sample : part}
          </span>,
        ];
      }
      return formatBasicText(part);
    });
  };

  const handleSubmit = async () => {
    const nameLen = (formData.templateName?.trim() || '').length;
    if (!nameLen) { toast.warning(ft('toastEnterName')); return; }
    if (nameLen < MIN_TEMPLATE_NAME_LENGTH) { toast.warning(ft('hintNameMinLength')); return; }

    const bodyText = formData.messageBody?.trim() || '';
    const bodyOk = bodyText.length > 0 && bodyText !== LEGACY_DEFAULT_MESSAGE_BODY;
    if (!bodyOk) { toast.warning(ft('toastEnterBody')); return; }
    const bodyPlaceholders = getTemplatePlaceholdersInOrder(bodyText);
    if (bodyPlaceholders.length > 0) {
      const missing = bodyPlaceholders.filter((label) => !getVariableSampleValue(variables, label));
      if (missing.length > 0) {
        toast.warning(`Please provide sample values for variable(s): ${missing.join(', ')}`);
        return;
      }
    }

    const mediaHeaderTypes = ['IMAGE', 'VIDEO', 'DOCUMENT'];
    if (mediaHeaderTypes.includes(formData.headerType) && !mediaUrl?.trim()) {
      toast.warning(`Please upload a ${formData.headerType.toLowerCase()} before submitting.`);
      return;
    }

    const headerText = formData.headerType === 'TEXT' ? (formData.headerText?.trim() || '') : '';
    if (headerText && headerHasVariable(headerText)) {
      toast.warning('Header variables are not supported yet. Use plain text in the header.');
      return;
    }

    const formattingWarnings = [
      ...getVariableFormattingWarnings(bodyText).map((w) => `Message body: ${w}`),
      ...getVariableFormattingWarnings(headerText).map((w) => `Header: ${w}`),
    ];
    if (formattingWarnings.length > 0) {
      toast.warning(`Meta formatting: ${formattingWarnings[0]}`);
      return;
    }

    if (configuredButtons.length > 0) {
      if (configuredButtonsHasQuickReply(configuredButtons) && configuredButtonsHasCta(configuredButtons)) {
        toast.warning(ft('cannotMixButtonTypes'));
        return;
      }
      for (let i = 0; i < configuredButtons.length; i += 1) {
        const err = getButtonValidationError(configuredButtons[i], ft);
        if (err) {
          const msg = err.vars ? ft(err.key, err.vars) : ft(err.key);
          toast.warning(
            configuredButtons.length > 1
              ? `${ft('buttonValidationPrefix', { index: i + 1 })} ${msg}`
              : msg,
          );
          return;
        }
      }
    }

    setIsSubmitting(true);
    try {
      const finalComponents = [];
      if (headerText) {
        finalComponents.push(
          attachHeaderExample({ type: 'HEADER', format: 'TEXT', text: headerText }, headerText, headerVariables),
        );
      }
      if (bodyText) {
        finalComponents.push(
          attachBodyExample({ type: 'BODY', text: bodyText }, bodyText, variables),
        );
      }
      const footerForSubmit = canCustomizeFooter
        ? (formData.footerText?.trim() || '')
        : DEFAULT_FOOTER_TEXT;
      if (footerForSubmit) finalComponents.push({ type: 'FOOTER', text: footerForSubmit });
      if (configuredButtons.length > 0) {
        for (const btn of configuredButtons) {
          if (btn.label.trim().length > META_BUTTON_LABEL_MAX) {
            toast.warning(ft('buttonLabelTooLong', { max: META_BUTTON_LABEL_MAX }));
            return;
          }
        }
        const buttons = configuredButtons.map((btn) => buildMetaButtonPayload(btn));
        finalComponents.push({ type: 'BUTTONS', buttons });
      }
      const sanitizedComponents = finalComponents.filter((c) => {
        if (c.type === 'HEADER') return formData.headerType === 'TEXT' && c.text?.trim().length > 0;
        return true;
      });
      const isConsent = formData.purpose === 'CONSENT';
      const metaCategory = isConsent ? 'UTILITY' : (formData.category || 'MARKETING');
      const payload = {
        name: formData.templateName,
        language: formData.language || 'en_US',
        category: metaCategory,
        phoneNumberId: formData.selectedAccount,
        purpose: formData.purpose || 'MARKETING',
        is_consent: isConsent,
        template_purpose: isConsent ? 'consent' : (formData.purpose || 'marketing').toLowerCase(),
        components: sanitizedComponents,
      };
      if (['IMAGE', 'VIDEO', 'DOCUMENT'].includes(formData.headerType) && mediaUrl) {
        if (formData.headerType === 'IMAGE')    payload.image    = mediaUrl;
        if (formData.headerType === 'VIDEO')    payload.video    = mediaUrl;
        if (formData.headerType === 'DOCUMENT') payload.document = mediaUrl;
      }

      let response;
      if (editTemplateId) {
        response = await marketingService.editTemplate({ ...payload, templateId: editTemplateId });
      } else if (formData.headerType === 'IMAGE') {
        response = await marketingService.createImageTemplate(payload);
      } else if (formData.headerType === 'VIDEO') {
        response = await marketingService.createVideoTemplate(payload);
      } else if (formData.headerType === 'DOCUMENT') {
        response = await marketingService.createDocumentTemplate(payload);
      } else {
        response = await marketingService.createTemplate(payload);
      }
      if (response && (response.responseCode === '00' || response.status === '00')) {
        const metaStatus = String(response?.response?.status || '').toUpperCase();
        if (metaStatus === 'REJECTED') {
          toast.warning(
            'Template was sent to Meta but rejected. Use clear marketing copy (not placeholder text), realistic variable samples, and spaces around {{variables}}.',
          );
        } else if (metaStatus === 'PENDING' || metaStatus === 'IN_APPEAL') {
          toast.success(ft('toastSubmitted'));
        } else {
          toast.success(response?.responseMessage || ft('toastCreated'));
        }
        setTimeout(() => navigate('/dashboard/template/list'), metaStatus === 'REJECTED' ? 2500 : 1500);
      } else {
        toast.error(response?.responseMessage || ft('toastFailed'));
      }
    } catch (err) {
      console.error('Submission error:', err);
      toast.error(ft('toastError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const effectiveFooterText = canCustomizeFooter
    ? (formData.footerText?.trim() || '')
    : DEFAULT_FOOTER_TEXT;
  const footerSectionSummary = effectiveFooterText
    ? effectiveFooterText.slice(0, 36)
    : ft('summaryFooterEmpty');
  const buttonsSectionSummary =
    configuredButtons.length === 0
      ? ft('summaryButtonsNone')
      : ft('summaryButtonsCount', { count: configuredButtons.length });

  const hasMultipleWhatsappAccounts = whatsappNumbers.length > 1;
  const nameLen = (formData.templateName?.trim() || '').length;
  const nameValid = nameLen >= MIN_TEMPLATE_NAME_LENGTH;
  const bodyFilled =
    (formData.messageBody?.trim() || '').length > 0
    && formData.messageBody?.trim() !== LEGACY_DEFAULT_MESSAGE_BODY;
  const highlightNameInput = !nameValid;
  const highlightBodyInput = nameValid;

  const flowStep = nameValid ? 2 : 1;

  const buttonsReady =
    configuredButtons.length === 0
    || configuredButtons.every((btn) => !getButtonValidationError(btn, ft));

  const sendEnabled =
    nameValid
    && bodyFilled
    && buttonsReady
    && !(whatsappNumbers.length > 0 && !formData.selectedAccount);

  const floatingHint = useMemo(() => {
    if (!nameLen) return ft('hintEnterName');
    if (!nameValid) return ft('hintNameMinLength');
    if (!bodyFilled) return ft('hintWriteBody');
    if (!buttonsReady && configuredButtons.length > 0) {
      for (let i = 0; i < configuredButtons.length; i += 1) {
        const err = getButtonValidationError(configuredButtons[i], ft);
        if (err) {
          const msg = err.vars ? ft(err.key, err.vars) : ft(err.key);
          return configuredButtons.length > 1
            ? `${ft('buttonValidationPrefix', { index: i + 1 })} ${msg}`
            : msg;
        }
      }
      return ft('hintCompleteButtons');
    }
    if (whatsappNumbers.length > 0 && !formData.selectedAccount) {
      return hasMultipleWhatsappAccounts ? ft('hintChooseAccount') : ft('hintNoAccount');
    }
    return '';
  }, [
    nameLen,
    nameValid,
    bodyFilled,
    formData.selectedAccount,
    whatsappNumbers.length,
    hasMultipleWhatsappAccounts,
    buttonsReady,
    configuredButtons,
    ft,
  ]);

  const renderTopSection = () => (
    <div ref={topSectionRef}>
      <FormSection
        title={ft('sectionName')}
        titleSuffix={ft('required')}
        subtitle={ft('sectionNameHint')}
        tourStepKey={createTemplateHelpStep.REVIEW}
        expanded
        collapsible={false}
        dataTour="ct-review"
      >
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start">
          <div className="w-full min-w-0 sm:flex-[3]">
            <label htmlFor="template-name" className="text-[10px] font-medium text-[#667781] block mb-1">
              {ft('nameLabel')} <span className="text-[#ef4444]" aria-hidden>*</span>
            </label>
            <input
              id="template-name"
              type="text"
              placeholder={ft('namePlaceholder')}
              autoComplete="off"
              className={`w-full px-2.5 py-2 rounded-lg text-[12px] text-[#111b21] outline-none transition-all ${
                highlightNameInput
                  ? FLOW_FIELD_HIGHLIGHT_CLASS
                  : 'border border-[#e9edef] bg-[#f0f2f5] focus:border-[#1d4ed8] focus:bg-white focus:shadow-[0_0_0_2px_rgba(147,197,253,0.35)]'
              }`}
              value={formData.templateName}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  templateName: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_'),
                })
              }
            />
            <p className="text-[9px] text-[#aebac1] mt-0.5">{ft('nameHint')}</p>
          </div>
          <div className="w-full min-w-0 sm:flex-[2]">
            <label htmlFor="template-purpose" className="text-[10px] font-medium text-[#667781] block mb-1">
              <span className="flex items-center justify-between">
                <span>Category / Purpose</span>
                {formData.purpose === 'CONSENT' && (
                  <span className="text-[9px] font-bold text-amber-700 bg-amber-100 px-1 rounded">Meta: UTILITY</span>
                )}
              </span>
            </label>
            <select
              id="template-purpose"
              className={`w-full px-2.5 py-2 rounded-lg text-[12px] text-[#111b21] border outline-none transition-colors ${
                formData.purpose === 'CONSENT'
                  ? 'border-amber-300 bg-amber-50/60 font-medium text-amber-900 focus:border-amber-500'
                  : 'border-transparent bg-[#f0f2f5] focus:border-[#aebac1]'
              }`}
              value={formData.purpose || 'MARKETING'}
              onChange={(e) => handleCategoryChange(e.target.value)}
            >
              <option value="MARKETING">Marketing (Promotions)</option>
              <option value="CONSENT">WhatsApp Consent Request</option>
              <option value="UTILITY">Utility (Updates / Alerts)</option>
              <option value="AUTHENTICATION">Authentication (OTPs)</option>
            </select>
          </div>
          <div className="w-full min-w-0 sm:flex-1">
            <label htmlFor="template-language" className="text-[10px] font-medium text-[#667781] block mb-1">
              {ft('languageLabel')}
            </label>
            <select
              id="template-language"
              className="w-full px-2.5 py-2 bg-[#f0f2f5] rounded-lg text-[12px] text-[#111b21] border border-transparent outline-none focus:border-[#aebac1] transition-colors"
              value={formData.language}
              onChange={(e) => setFormData({ ...formData, language: e.target.value })}
            >
              {languageOptions.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        {hasMultipleWhatsappAccounts && (
          <div className="mt-2.5 pt-2.5 border-t border-[#f0f2f5]">
            <label htmlFor="template-whatsapp-account" className="text-[10px] font-medium text-[#667781] block mb-1">
              {ft('whatsappAccountLabel')}
            </label>
            <select
              id="template-whatsapp-account"
              className="w-full px-2.5 py-2 bg-[#f0f2f5] rounded-lg text-[12px] text-[#111b21] border border-transparent outline-none focus:border-[#aebac1] transition-colors"
              value={formData.selectedAccount}
              onChange={(e) => setFormData({ ...formData, selectedAccount: e.target.value })}
            >
              <option value="">{ft('chooseNumber')}</option>
              {whatsappNumbers.map((num) => (
                <option key={num.phone_no_id} value={num.phone_no_id}>
                  {num.phone_no}
                </option>
              ))}
            </select>
          </div>
        )}
      </FormSection>
    </div>
  );

  // ── Step 1 ────────────────────────────────────────────────────────────────
  const renderStep1 = () => (
    <>
      <FormSection
        title={ft('headerSection')}
        titleSuffix={ft('optional')}
        tourStepKey={createTemplateHelpStep.HEADER}
        collapsible={false}
        dataTour="ct-header"
      >
        <div role="radiogroup" aria-label={ft('headerTitleAria')} className="space-y-2">
          <p className="text-[10px] text-[#667781] leading-snug">
            {ft('headerHelper')}
          </p>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
            {headerTypeOptions.map((item) => {
              const selected = formData.headerType === item.id;
              return (
                <label
                  key={item.id}
                  className={`flex min-h-[36px] cursor-pointer items-center justify-center rounded-lg border px-2 py-2 text-center transition-all ${
                    selected
                      ? 'border-[#1d4ed8] bg-[#dbeafe] text-[#1e40af] shadow-sm ring-1 ring-[#93c5fd]'
                      : 'border-[#e9edef] bg-white text-[#54656f] hover:border-[#aebac1] hover:bg-[#f8fafc]'
                  }`}
                >
                  <input
                    type="radio"
                    name="templateTitleType"
                    value={item.id}
                    checked={selected}
                    onChange={() => handleHeaderTypeChange(item.id)}
                    className="sr-only"
                  />
                  <span className="text-[11px] font-semibold leading-tight">{item.label}</span>
                </label>
              );
            })}
          </div>
        </div>

        <AnimatePresence initial={false}>
          {formData.headerType !== 'NONE' && (
            <motion.div
              key={formData.headerType}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="mt-2.5 pt-2.5 border-t border-[#f0f2f5]">
                {formData.headerType === 'TEXT' && (
                  <div className="space-y-2">
                    <label className="text-[10px] font-medium text-[#667781]">
                      {ft('headerTextLabel')}
                    </label>
                    <input
                      ref={headerTextRef}
                      type="text"
                      className="w-full px-2.5 py-2 bg-[#f0f2f5] border border-transparent rounded-lg text-[12px] text-[#111b21] placeholder:text-[#aebac1] outline-none focus:border-[#1d4ed8] transition-colors"
                      placeholder={ft('headerTextPlaceholder')}
                      value={formData.headerText}
                      onChange={(e) => setFormData({ ...formData, headerText: e.target.value })}
                    />
                    <p className="text-[10px] text-[#667781]">{ft('headerNoVars')}</p>
                    {headerHasVariable(formData.headerText) && (
                      <p className="text-[10px] text-[#b45309] font-medium">
                        {ft('headerRemoveVars')}
                      </p>
                    )}
                  </div>
                )}

                {['IMAGE', 'VIDEO', 'DOCUMENT'].includes(formData.headerType) && (
                  <div className="flex flex-col gap-2">
                    <div className="relative border border-dashed border-[#e9edef] rounded-lg p-4 flex flex-col items-center justify-center gap-2 bg-[#f0f2f5] hover:bg-white hover:border-[#1d4ed8] transition-all cursor-pointer group">
                      <input
                      type="file"
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      onChange={handleMediaUpload}
                      accept={
                        formData.headerType === 'IMAGE'
                          ? 'image/*'
                          : formData.headerType === 'VIDEO'
                            ? 'video/*,.mp4'
                            : 'application/pdf,.pdf'
                      }
                    />
                    {isUploading ? (
                      <>
                        <Loader2 size={22} className="text-[#1d4ed8] animate-spin" />
                        <p className="text-[11px] text-[#667781]">{ft('uploading')}</p>
                      </>
                    ) : mediaUrl ? (
                      <div className="text-center">
                        <CheckCircle2 size={24} className="text-[#1d4ed8] mx-auto mb-1" />
                        <p className="text-[11px] font-semibold text-[#111b21]">{ft('mediaLinked')}</p>
                        <p className="text-[10px] text-[#667781] mt-0.5 truncate max-w-[180px]">{mediaFile?.name}</p>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setMediaUrl('');
                            setMediaFile(null);
                          }}
                          className="mt-1.5 text-[10px] text-[#667781] hover:text-[#f15c6d] transition-colors"
                        >
                          {ft('remove')}
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="w-9 h-9 bg-white rounded-lg shadow-sm flex items-center justify-center text-[#aebac1] group-hover:text-[#1d4ed8] transition-colors">
                          <Plus size={18} />
                        </div>
                        <div className="text-center">
                          <p className="text-[12px] font-medium text-[#111b21]">
                            {ft('uploadMedia', { type: formData.headerType.toLowerCase() })}
                          </p>
                          <p className="text-[10px] text-[#667781] mt-0.5">
                            {formData.headerType === 'VIDEO' ? ft('videoLimit') : ft('fileLimit')}
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                  {!mediaUrl && (
                    <button
                      type="button"
                      onClick={() => setIsLibraryModalOpen(true)}
                      className="w-full py-2.5 border border-[#d1d7db] rounded-lg text-[13px] font-medium text-[#111b21] bg-white hover:bg-[#f0f2f5] transition-colors flex items-center justify-center gap-2"
                    >
                      <FolderOpen size={16} className="text-[#54656f]" />
                      {ft('browseLibrary') || 'Browse Media Library'}
                    </button>
                  )}
                </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </FormSection>

      <div ref={messageBodySectionRef}>
      <FormSection
        title={ft('messageBodySection')}
        titleSuffix={ft('required')}
        subtitle={ft('messageBodyHint')}
        tourStepKey={createTemplateHelpStep.BODY}
        variant="default"
        collapsible={false}
        dataTour="ct-body"
        headerToolbar={
          <MessageBodyToolbar
            emojiPickerRef={emojiPickerRef}
            showEmojiPicker={showEmojiPicker}
            onToggleEmojiPicker={() => setShowEmojiPicker((open) => !open)}
            onInsertEmoji={insertEmoji}
            onBold={() => applyFormatting('*')}
            onItalic={() => applyFormatting('_')}
            onAddVariable={() => openVariablePicker('body')}
            onOpenVariableGuide={() => setShowVariableGuide(true)}
            ft={ft}
          />
        }
      >
          <MessageBodyField
            id="template-message-body"
            textareaRef={messageBodyRef}
            value={formData.messageBody}
            onChange={(e) => setFormData({ ...formData, messageBody: e.target.value })}
            placeholder={ft('messagePlaceholder')}
            className={
              highlightBodyInput
                ? `rounded-lg ${FLOW_FIELD_HIGHLIGHT_CLASS}`
                : ''
            }
          />
      </FormSection>
      </div>
    </>
  );

  // ── Step 2 ────────────────────────────────────────────────────────────────
  const renderStep2 = () => (
    <>
      {(formData.category === 'MARKETING' || !formData.category) && formData.purpose !== 'CONSENT' && (
        <div className="rounded-xl border border-blue-200 bg-gradient-to-br from-blue-50/80 to-indigo-50/40 p-3.5 mb-3 transition-all shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs">
                <ShieldCheck size={16} />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-[12px] font-bold text-[#111b21]">
                    {ft('addMarketingOptOutTitle')}
                  </h4>
                  <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-[9px] font-semibold text-blue-700">
                    {ft('metaRecommended')}
                  </span>
                </div>
                <p className="text-[11px] text-[#475569] leading-relaxed">
                  {ft('addMarketingOptOutDesc')}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={includeMarketingOptOut}
              onClick={() => handleToggleMarketingOptOut(!includeMarketingOptOut)}
              className={`relative shrink-0 w-11 h-6 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
                includeMarketingOptOut ? 'bg-blue-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                  includeMarketingOptOut ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      )}

      <FormSection
        title={ft('footerSection')}
        titleSuffix={ft('optional')}
        summary={footerSectionSummary}
        tourStepKey={createTemplateHelpStep.FOOTER}
        expanded={sectionOpen.footer}
        onToggle={() => toggleSection('footer')}
        dataTour="ct-footer"
      >
        {canCustomizeFooter ? (
          <div className="space-y-2">
            <input
              type="text"
              className="w-full px-2.5 py-2 bg-[#f0f2f5] border border-transparent rounded-lg text-[12px] text-[#111b21] placeholder:text-[#aebac1] outline-none focus:border-[#1d4ed8] transition-colors"
              value={formData.footerText}
              onChange={(e) => setFormData({ ...formData, footerText: e.target.value })}
              placeholder={ft('footerPlaceholder')}
            />
            <button
              type="button"
              onClick={() => setFormData({ ...formData, footerText: '' })}
              className="text-[10px] font-medium text-[#667781] hover:text-[#f15c6d] transition-colors"
            >
              {ft('removeFooterFromMessage')}
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center gap-2 rounded-lg border border-[#e9edef] bg-[#f8fafc] px-2.5 py-2">
              <Lock size={14} className="shrink-0 text-[#667781]" aria-hidden />
              <span className="flex-1 text-[12px] font-medium text-[#111b21]">{DEFAULT_FOOTER_TEXT}</span>
              <span className="shrink-0 rounded-full bg-[#eff6ff] px-2 py-0.5 text-[9px] font-semibold text-[#1d4ed8]">
                {ft('included')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowFooterUpgradeModal(true)}
              className="flex w-full items-center justify-between rounded-xl border border-amber-400/40 bg-gradient-to-r from-amber-50 to-[#fffbeb] px-3 py-2.5 text-left transition-all hover:from-amber-100 hover:to-yellow-50"
            >
              <span className="flex items-center gap-2 text-[11px] font-semibold text-[#92400e]">
                {ft('removeOrEditFooter')}
              </span>
              <PremiumProBadge unlocked={false} size="sm" showLabel label={ft('proBadge')} />
            </button>
          </div>
        )}
      </FormSection>

      <FormSection
        title={ft('buttonsSection')}
        titleSuffix={ft('recommended')}
        summary={buttonsSectionSummary}
        tourStepKey={createTemplateHelpStep.BUTTONS}
        expanded={sectionOpen.buttons}
        onToggle={() => toggleSection('buttons')}
        dataTour="ct-buttons"
      >
        <div className="space-y-2">
          {/* Button type selector */}
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'cta', icon: Globe, label: ft('ctaType'), desc: ft('ctaDesc') },
              { id: 'quick_reply', icon: MessageSquare, label: ft('quickReplyType'), desc: ft('quickReplyDesc') },
            ].map((bt) => (
              <button
                key={bt.id}
                type="button"
                onClick={() => trySetActiveButtonType(bt.id)}
                className={`p-2 rounded-lg border text-left transition-all ${
                  activeButtonType === bt.id
                    ? 'border-[#1d4ed8] bg-[#dbeafe]/30'
                    : 'border-[#e9edef] hover:border-[#aebac1]'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${activeButtonType === bt.id ? 'bg-[#dbeafe] text-[#1e40af]' : 'bg-[#f0f2f5] text-[#667781]'}`}>
                    <bt.icon size={15} />
                  </div>
                  {activeButtonType === bt.id && <CheckCircle2 size={14} className="text-[#1d4ed8]" />}
                </div>
                <p className={`text-[12px] font-semibold ${activeButtonType === bt.id ? 'text-[#111b21]' : 'text-[#667781]'}`}>{bt.label}</p>
                <p className="text-[10px] text-[#aebac1] mt-0.5">{bt.desc}</p>
              </button>
            ))}
          </div>

          {/* Meta warning */}
          <div className="flex items-start gap-2 px-2 py-1.5 bg-[#fff8e1] rounded-lg border border-[#fde68a]">
            <Info size={12} className="text-[#b45309] mt-0.5 shrink-0" />
            <p className="text-[10px] text-[#92400e]">
              {activeButtonType === 'cta' ? ft('metaCtaButtonLimit') : ft('metaButtonLimit')}
            </p>
          </div>



          {/* Configured buttons */}
          <div className="space-y-3">
            {configuredButtons.map((btn, index) => {
              const staticUrlTrimmed = btn.type === 'URL' && !btn.urlIsDynamic
                ? String(btn.destination || '').trim()
                : '';
              const staticUrlInvalid = Boolean(staticUrlTrimmed) && !isValidMetaButtonUrl(staticUrlTrimmed);
              const dynamicUrlBase = btn.type === 'URL' && btn.urlIsDynamic
                ? getDynamicUrlBase(btn.destination)
                : '';
              const dynamicUrlBaseTrimmed = String(dynamicUrlBase || '').trim();
              const dynamicUrlBaseInvalid =
                Boolean(dynamicUrlBaseTrimmed) && !isValidMetaButtonUrl(dynamicUrlBaseTrimmed);
              return (
              <div key={index} className="bg-[#f0f2f5] rounded-xl p-4 relative border border-[#e9edef]">
                <div className="absolute left-0 top-3 bottom-3 w-0.5 bg-[#1d4ed8] rounded-r" />
                <div className="flex items-start gap-3 pl-3">
                  <div className="flex-1 space-y-2.5">
                    {btn.type !== 'QUICK_REPLY' && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-white border border-[#e9edef] px-2 py-0.5 text-[9px] font-semibold text-[#667781]">
                        {btn.type === 'PHONE_NUMBER' ? (
                          <><Phone size={10} className="text-[#1d4ed8]" /> {ft('callButtonType')}</>
                        ) : isCataloguePresetButton(btn) ? (
                          <><ShoppingBag size={10} className="text-[#1d4ed8]" /> {ft('catalogueButtonType')}</>
                        ) : (
                          <><Globe size={10} className="text-[#1d4ed8]" /> {ft('websiteButtonType')}</>
                        )}
                      </span>
                    )}
                    {btn.type === 'QUICK_REPLY' ? (
                      <div>
                        {(btn.isOptOut || ['stop', 'stop promotions'].includes(btn.label?.trim().toLowerCase())) && (
                          <div className="mb-1.5">
                            <span className="inline-flex items-center gap-1 rounded-md bg-blue-100 border border-blue-200 px-2 py-0.5 text-[9px] font-semibold text-blue-700">
                              <ShieldCheck size={10} /> {ft('optOutButtonBadge')}
                            </span>
                          </div>
                        )}
                        <label className="text-[10px] font-medium text-[#667781] block mb-1">{ft('quickReplyLabel')}</label>
                        <input
                          type="text"
                          maxLength={META_BUTTON_LABEL_MAX}
                          className="w-full px-3 py-2 bg-white border border-[#e9edef] rounded-lg text-[13px] outline-none focus:border-[#1d4ed8] transition-colors"
                          placeholder={ft('quickReplyPlaceholder')}
                          value={btn.label}
                          onChange={(e) => updateButton(index, 'label', e.target.value)}
                        />
                      </div>
                    ) : (
                      <>
                        {isCataloguePresetButton(btn) ? (
                          <div className="rounded-lg border border-[#93c5fd] bg-[#eff6ff] px-3 py-2.5">
                            <p className="text-[10px] text-[#475569] leading-relaxed">
                              {ft('catalogueButtonDescription', { label: btn.label || ft('defaultCatalogueButtonText') })}
                            </p>
                          </div>
                        ) : (
                          <>
                        <div>
                          <label className="text-[10px] font-medium text-[#667781] block mb-1">{ft('buttonLabel')}</label>
                          <input
                            type="text"
                            maxLength={META_BUTTON_LABEL_MAX}
                            className="w-full px-3 py-2 bg-white border border-[#e9edef] rounded-lg text-[13px] outline-none focus:border-[#1d4ed8] transition-colors"
                            placeholder={
                              btn.type === 'PHONE_NUMBER'
                                ? ft('callButtonLabelPlaceholder')
                                : ft('buttonTextPlaceholder')
                            }
                            value={btn.label}
                            onChange={(e) => updateButton(index, 'label', e.target.value)}
                          />
                        </div>
                        {btn.type === 'URL' ? (
                          <div className="space-y-2">
                            <div>
                              <label className="text-[10px] font-medium text-[#667781] block mb-1">
                                {ft('urlLinkType')}
                              </label>
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => updateButton(index, 'urlIsDynamic', false)}
                                  className={`flex-1 px-2 py-1.5 rounded-lg text-[10px] font-semibold border transition-colors ${
                                    !btn.urlIsDynamic
                                      ? 'border-[#1d4ed8] bg-[#dbeafe] text-[#1e40af]'
                                      : 'border-[#e9edef] bg-white text-[#667781] hover:border-[#aebac1]'
                                  }`}
                                >
                                  {ft('urlTypeStatic')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateButton(index, 'urlIsDynamic', true)}
                                  className={`flex-1 px-2 py-1.5 rounded-lg text-[10px] font-semibold border transition-colors ${
                                    btn.urlIsDynamic
                                      ? 'border-[#1d4ed8] bg-[#dbeafe] text-[#1e40af]'
                                      : 'border-[#e9edef] bg-white text-[#667781] hover:border-[#aebac1]'
                                  }`}
                                >
                                  {ft('urlTypeDynamic')}
                                </button>
                              </div>
                            </div>

                            {!btn.urlIsDynamic ? (
                              <div>
                                <label className="text-[10px] font-medium text-[#667781] block mb-1">
                                  {ft('websiteUrl')}
                                </label>
                                <input
                                  type="url"
                                  className={`w-full px-3 py-2 bg-white border rounded-lg text-[13px] outline-none transition-colors ${
                                    staticUrlInvalid
                                      ? 'border-[#ef4444] focus:border-[#ef4444]'
                                      : 'border-[#e9edef] focus:border-[#1d4ed8]'
                                  }`}
                                  placeholder={ft('urlPlaceholder')}
                                  value={btn.destination}
                                  onChange={(e) => updateButton(index, 'destination', e.target.value)}
                                  aria-invalid={staticUrlInvalid}
                                />
                                {staticUrlInvalid ? (
                                  <p className="mt-1 text-[9px] font-medium text-[#ef4444]">{ft('invalidUrl')}</p>
                                ) : (
                                  <p className="mt-1 text-[9px] text-[#8696a0]">{ft('staticUrlHint')}</p>
                                )}
                              </div>
                            ) : (
                              <>
                                <div>
                                  <label className="text-[10px] font-medium text-[#667781] block mb-1">
                                    {ft('urlBaseLabel')}
                                  </label>
                                  <input
                                    type="url"
                                    className={`w-full px-3 py-2 bg-white border rounded-lg text-[13px] outline-none transition-colors ${
                                      dynamicUrlBaseInvalid
                                        ? 'border-[#ef4444] focus:border-[#ef4444]'
                                        : 'border-[#e9edef] focus:border-[#1d4ed8]'
                                    }`}
                                    placeholder={ft('urlBasePlaceholder')}
                                    value={dynamicUrlBase}
                                    onChange={(e) => updateButton(index, 'destination', e.target.value)}
                                    aria-invalid={dynamicUrlBaseInvalid}
                                  />
                                  {dynamicUrlBaseInvalid ? (
                                    <p className="mt-1 text-[9px] font-medium text-[#ef4444]">{ft('invalidDynamicUrl')}</p>
                                  ) : (
                                    <p className="mt-1 text-[9px] text-[#8696a0]">{ft('dynamicUrlHint')}</p>
                                  )}
                                </div>
                                <div>
                                  <label className="text-[10px] font-medium text-[#667781] block mb-1">
                                    {ft('urlExampleLabel')}
                                  </label>
                                  <input
                                    type="url"
                                    className="w-full px-3 py-2 bg-white border border-[#e9edef] rounded-lg text-[13px] outline-none focus:border-[#1d4ed8] transition-colors"
                                    placeholder={ft('urlExamplePlaceholder')}
                                    value={btn.urlExample || ''}
                                    onChange={(e) => updateButton(index, 'urlExample', e.target.value)}
                                  />
                                  <p className="mt-1 text-[9px] text-[#8696a0]">{ft('urlExampleHint')}</p>
                                </div>
                                {btn.destination && btn.urlExample && isValidDynamicUrlExample(btn.destination, btn.urlExample) && (
                                  <div className="rounded-lg border border-[#86efac] bg-[#dcfce7] px-2.5 py-2">
                                    <p className="text-[9px] font-semibold text-[#15803d]">{ft('urlPreviewLabel')}</p>
                                    <p className="text-[10px] text-[#166534] break-all mt-0.5">{btn.urlExample}</p>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        ) : (
                          <div>
                            <label className="text-[10px] font-medium text-[#667781] block mb-1">
                              {ft('phoneNumber')}
                            </label>
                            <input
                              type="tel"
                              inputMode="numeric"
                              className="w-full px-3 py-2 bg-white border border-[#e9edef] rounded-lg text-[13px] outline-none focus:border-[#1d4ed8] transition-colors"
                              placeholder={ft('phonePlaceholder')}
                              value={btn.destination}
                              onChange={(e) => updateButton(index, 'destination', e.target.value)}
                              onBlur={() => {
                                const formatted = formatMetaPhoneForTemplateButton(btn.destination);
                                if (formatted && formatted !== btn.destination) {
                                  updateButton(index, 'destination', formatted);
                                }
                              }}
                            />
                            <p className="mt-1 text-[9px] text-[#8696a0]">{ft('phoneHint')}</p>
                          </div>
                        )}
                          </>
                        )}
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeButton(index)}
                    className="p-1.5 text-[#aebac1] hover:text-[#f15c6d] transition-colors mt-1"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
              );
            })}

            {activeButtonType === 'cta' ? (
              configuredButtons.length < MAX_BUTTONS && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => addNewButton('CATALOGUE')}
                    disabled={
                      hasCataloguePresetButton
                      || countConfiguredButtonsByType(configuredButtons, 'URL') >= META_MAX_URL_BUTTONS
                    }
                    className="py-2.5 border-2 border-dashed border-[#e9edef] rounded-xl text-[#667781] hover:text-[#1d4ed8] hover:border-[#1d4ed8] hover:bg-[#dbeafe]/20 transition-all flex items-center justify-center gap-2 text-[12px] font-medium disabled:opacity-40 disabled:pointer-events-none"
                  >
                    <ShoppingBag size={15} />
                    {ft('addCatalogueButton')}
                  </button>
                  <button
                    type="button"
                    onClick={() => addNewButton('URL')}
                    disabled={countConfiguredButtonsByType(configuredButtons, 'URL') >= META_MAX_URL_BUTTONS}
                    className="py-2.5 border-2 border-dashed border-[#e9edef] rounded-xl text-[#667781] hover:text-[#1d4ed8] hover:border-[#1d4ed8] hover:bg-[#dbeafe]/20 transition-all flex items-center justify-center gap-2 text-[12px] font-medium disabled:opacity-40 disabled:pointer-events-none"
                  >
                    <Globe size={15} />
                    {ft('addWebsiteButton')}
                  </button>
                  <button
                    type="button"
                    onClick={() => addNewButton('PHONE_NUMBER')}
                    disabled={
                      countConfiguredButtonsByType(configuredButtons, 'PHONE_NUMBER') >= META_MAX_PHONE_BUTTONS
                    }
                    className="py-2.5 border-2 border-dashed border-[#e9edef] rounded-xl text-[#667781] hover:text-[#1d4ed8] hover:border-[#1d4ed8] hover:bg-[#dbeafe]/20 transition-all flex items-center justify-center gap-2 text-[12px] font-medium disabled:opacity-40 disabled:pointer-events-none"
                  >
                    <Phone size={15} />
                    {ft('addCallButton')}
                  </button>
                </div>
              )
            ) : (
              configuredButtons.length < META_MAX_QUICK_REPLY_BUTTONS && (
                <button
                  type="button"
                  onClick={() => addNewButton()}
                  className="w-full py-3 border-2 border-dashed border-[#e9edef] rounded-xl text-[#667781] hover:text-[#1d4ed8] hover:border-[#1d4ed8] hover:bg-[#dbeafe]/20 transition-all flex items-center justify-center gap-2 text-[13px] font-medium"
                >
                  <Plus size={16} />
                  {ft('addReplyButton')}
                  <span className="text-[10px] text-[#aebac1] ml-1">
                    ({configuredButtons.length}/{META_MAX_QUICK_REPLY_BUTTONS})
                  </span>
                </button>
              )
            )}
          </div>
        </div>
      </FormSection>
    </>
  );

  const renderFormContent = () => (
    <div className="flex flex-col gap-3 pb-24">
      {renderTopSection()}
      <div ref={messageSectionRef} className="flex flex-col gap-3">
        {renderStep1()}
      </div>
      <div ref={optionsSectionRef} className="flex flex-col gap-3">
        {renderStep2()}
      </div>
    </div>
  );

  // ── Phone mockup (WhatsApp-style, portrait aspect) ─────────────────────────
  const previewInitials = (formData.templateName || 'business')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 2)
    .toUpperCase() || 'B';

  const phoneMockupNode = (
    <div className="mx-auto w-full max-w-[min(268px,100%)] select-none">
      <div className="relative overflow-hidden rounded-[1.65rem] border-[5px] border-[#2a3942] bg-[#111b21] p-2 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.35)]">
        <div
          className="pointer-events-none absolute left-1/2 top-0 z-20 h-3 w-14 -translate-x-1/2 rounded-b-lg bg-[#111b21]"
          aria-hidden
        />
        <div className="relative flex aspect-[9/19.5] w-full flex-col overflow-hidden rounded-[1.12rem] bg-[#efeae2]">
          {/* Chat header (WhatsApp green) */}
          <div className="flex shrink-0 items-center gap-2 border-b border-black/5 bg-[#1e3a8a] px-2.5 pb-2 pt-6 text-white shadow-sm">
            <ArrowLeft size={16} className="shrink-0 opacity-90" strokeWidth={2.2} />
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/25 bg-[#dfe5e7] text-[10px] font-semibold text-[#54656f]">
              {previewInitials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-semibold leading-tight">{ft('previewBusiness')}</p>
              <p className="text-[9px] font-medium text-[#93c5fd]">{ft('previewOnline')}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2 text-white/80">
              <Video size={15} strokeWidth={2} />
              <Search size={15} strokeWidth={2} />
              <MoreVertical size={15} strokeWidth={2} />
            </div>
          </div>

          {/* Chat body */}
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="min-h-0 flex-1 overflow-y-auto px-2.5 py-2">
              <div className="mb-2 flex justify-center">
                <span className="rounded-lg bg-black/[0.06] px-2 py-0.5 text-[8px] font-medium text-[#667781]">
                  {ft('previewToday')}
                </span>
              </div>

              <div className="relative w-[92%] max-w-[220px] rounded-xl rounded-tl-none bg-white shadow-sm ring-1 ring-black/[0.04]">
                <div className="absolute left-0 top-0 h-0 w-0 -translate-x-[5px] border-r-[6px] border-t-[6px] border-r-white border-t-transparent" />

                {formData.headerType !== 'TEXT' && formData.headerType !== 'NONE' ? (
                  <div className="p-1">
                    <div
                      className={`flex aspect-video items-center justify-center overflow-hidden rounded-lg text-center text-white ${
                        formData.headerType === 'IMAGE' && mediaUrl
                          ? 'bg-black/5'
                          : formData.headerType === 'IMAGE'
                            ? 'bg-gradient-to-br from-[#1d4ed8] to-[#1e40af]'
                            : formData.headerType === 'VIDEO'
                              ? 'bg-gradient-to-br from-purple-500 to-purple-700'
                              : 'bg-gradient-to-br from-slate-500 to-slate-700'
                      }`}
                    >
                      {formData.headerType === 'IMAGE' && mediaUrl ? (
                        <img src={mediaUrl} alt="Preview" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex flex-col items-center gap-1 px-2 py-4">
                          {formData.headerType === 'IMAGE' && <ImageIcon size={18} />}
                          {formData.headerType === 'VIDEO' && <Video size={18} />}
                          {formData.headerType === 'DOCUMENT' && <FileText size={18} />}
                          <p className="text-[8px] font-medium capitalize opacity-90">
                            {formData.headerType.toLowerCase()}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                ) : formData.headerType === 'TEXT' && formData.headerText ? (
                  <div className="px-2.5 pt-2">
                    <p className="border-b border-[#f0f2f5] pb-1.5 text-[11px] font-semibold text-[#111b21]">
                      {renderMessageContent(formData.headerText)}
                    </p>
                  </div>
                ) : null}

                <div className="px-2.5 py-2">
                  <p className="whitespace-pre-wrap text-[10px] font-medium leading-relaxed text-[#111b21]">
                    {renderMessageContent(formData.messageBody)}
                  </p>
                  {effectiveFooterText ? (
                    <p className="mt-1 text-[8px] italic text-[#667781]">{effectiveFooterText}</p>
                  ) : null}
                  <div className="mt-1 flex justify-end">
                    <span className="text-[7px] text-[#8696a0]">12:35 ✓✓</span>
                  </div>
                </div>

                {configuredButtons.length > 0 && (
                  <div className="divide-y divide-[#f0f2f5] border-t border-[#f0f2f5]">
                    {configuredButtons.map((btn, idx) => (
                      <div key={idx} className="flex items-center justify-center gap-1.5 py-2">
                        {btn.type === 'PHONE_NUMBER' ? (
                          <Phone size={9} className="text-[#1d4ed8]" />
                        ) : btn.type === 'QUICK_REPLY' ? (
                          <MessageSquare size={9} className="text-[#1d4ed8]" />
                        ) : isCataloguePresetButton(btn) ? (
                          <ShoppingBag size={9} className="text-[#1d4ed8]" />
                        ) : (
                          <Globe size={9} className="text-[#1d4ed8]" />
                        )}
                        <span className="text-[9px] font-semibold text-[#027eb5]">{btn.label || ft('previewAction')}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Composer */}
            <div className="flex shrink-0 items-center gap-2 border-t border-black/5 bg-[#f0f2f5] px-2 py-2">
              <div className="flex h-8 flex-1 items-center justify-between rounded-full border border-[#e9edef] bg-white px-3 shadow-sm">
                <span className="text-[9px] text-[#8696a0]">{ft('previewComposer')}</span>
                <Smile size={13} className="text-[#8696a0]" />
              </div>
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1d4ed8] text-white shadow-md">
                <MessageSquare size={14} fill="currentColor" className="opacity-95" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <PageWrapper
      title={t('marketing.createTemplateTitle')}
      subtitle={editTemplateId ? ft('editModeBanner') : t('marketing.createTemplateSubtitle')}
      icon={FilePlus}
      headerRight={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLibraryPicker(true)}
            className="flex items-center gap-1.5 rounded-lg border border-[#e9edef] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#54656f] shadow-sm transition hover:bg-[#f8fafc] hover:text-[#111b21]"
          >
            <BookOpen size={14} /> Start from Library
          </button>
          <ActionBtn
            type="button"
            onClick={() => setShowComplianceGuidelines(true)}
            title="Compliance Guidelines"
          >
            <ShieldCheck size={16} />
          </ActionBtn>
          <ActionBtn
            type="button"
            onClick={() => startFullCreateTemplateTour({ setCurrentStep: () => {}, t, language })}
            title={t('createTemplateTour.guidedTourTitle')}
          >
            <Wand2 size={16} />
          </ActionBtn>
        </div>
      }
      contentClass="overflow-hidden"
    >
      <div className="flex h-full overflow-hidden">
        {/* ── FORM AREA ───────────────────────────────────────────────── */}
        <div className="relative flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-3 bg-[#f0f2f5]">
            <div className="w-full">{renderFormContent()}</div>
          </div>
          <TemplateFloatingNav
            flowStep={flowStep}
            steps={templateFlowSteps}
            onSubmit={handleSubmit}
            onShowTip={() => startFullCreateTemplateTour({ setCurrentStep: () => {}, t, language })}
            isSubmitting={isSubmitting}
            sendEnabled={sendEnabled}
            hint={floatingHint}
            ft={ft}
          />
        </div>

        {/* ── LIVE PREVIEW (WhatsApp-style rail) ─────────────────────── */}
        <div className="flex w-[min(100%,300px)] shrink-0 flex-col overflow-hidden border-l border-[#e9edef] bg-[#f8fafc] lg:w-[308px]" data-tour="ct-preview">
          <div
            className="flex h-[62px] shrink-0 flex-col justify-center border-b border-[#e9edef] px-3 sm:px-4"
            style={{
              background: 'linear-gradient(to bottom, #f8fafc, #f1f5f9)',
              boxShadow: '0 1px 4px rgba(30,64,175,0.06)',
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold leading-tight text-[#111b21]">{ft('previewTitle')}</p>
                <p className="mt-0.5 truncate text-[11px] leading-tight text-[#667781]">{ft('previewSubtitle')}</p>
              </div>
              <TourHelpButton stepKey={createTemplateHelpStep.PREVIEW} />
            </div>
          </div>
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-3 py-4">
            {phoneMockupNode}
          </div>
        </div>
      </div>

      <TemplateVariablePickerModal
        isOpen={variablePickerTarget !== null}
        target={variablePickerTarget === 'header' ? 'header' : 'body'}
        onClose={() => setVariablePickerTarget(null)}
        onSelect={handleVariableAttributeSelect}
      />

      <TemplateVariableGuideModal
        isOpen={showVariableGuide}
        onClose={() => setShowVariableGuide(false)}
        onAddVariable={() => openVariablePicker('body')}
      />

      <FooterFeatureUpgradeModal
        open={showFooterUpgradeModal}
        onClose={() => {
          if (footerPremium.paymentProcessing) return;
          setShowFooterUpgradeModal(false);
          footerPremium.clearPaymentError();
        }}
        onUnlock={footerPremium.startPayment}
        processing={footerPremium.paymentProcessing}
        checkoutError={footerPremium.paymentError}
      />
      <ComplianceGuidelinesModal
        isOpen={showComplianceGuidelines}
        guidelines={complianceGuidelines}
        onClose={() => setShowComplianceGuidelines(false)}
        onAcknowledge={() => setShowComplianceGuidelines(false)}
      />

      <AnimatePresence>
        <MediaLibraryModal
          isOpen={isLibraryModalOpen}
          onClose={() => setIsLibraryModalOpen(false)}
          headerType={formData.headerType}
          onSelect={(url, item) => {
            setMediaUrl(url);
            setMediaFile({ name: item.original_name || item.file_name || 'Library Media' });
            toast.success('Media selected from library');
          }}
        />
      </AnimatePresence>

      {showLibraryPicker && (
        <Modal
          open
          onClose={() => setShowLibraryPicker(false)}
          title="Start from Library"
          size="lg"
          headerAccent
          bodyClassName="p-0"
        >
          <TemplateLibraryPicker
            userID={getUserIdFromToken()}
            onSelect={(template) => {
              setFormData((prev) => ({
                ...prev,
                templateName: suggestTemplateNameFromLibrary(template.title || template.name),
                messageBody: template.template_body || prev.messageBody,
                category: template.category || prev.category,
                language: template.language || prev.language,
              }));
              setShowLibraryPicker(false);
              toast.success('Template loaded from library');
            }}
          />
        </Modal>
      )}
    </PageWrapper>
  );
};

export default CreateTemplate;
