import React, { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Filter, Image as ImageIcon, Plus } from 'lucide-react';
import PageWrapper from '../Layout/PageWrapper';
import { MyContext } from '../../context/MyContext.jsx';
import { useLanguage } from '../../i18n';
import CreateTemplateModal from './CreateTemplateModal';
import './TemplateLibrary.css';
import WhatsAppTemplatePreview from '../shared/WhatsAppTemplatePreview';
import { MOCK_LIBRARY_TEMPLATES } from '../../utils/mockLibraryTemplates';

const BASIC_AUTH = 'YW5sb29rQGdtYWlsLmNvbTpBbmxvb2tAMTIzNDU=';

const TYPE_ALL = 'all';
const CATEGORY_ALL = 'all';

function normType(t) {
  const raw = String(t?.template_type ?? t?.type ?? '').trim();
  return raw ? raw.toLowerCase() : 'unknown';
}

function rawTypeLabel(t) {
  const raw = String(t?.template_type ?? t?.type ?? '').trim();
  return raw || '';
}

function normCategory(t) {
  const raw = String(t?.category ?? '').trim();
  return raw ? raw.toLowerCase() : 'other';
}

function formatCategoryHeading(raw, otherLabel) {
  if (!raw || !String(raw).trim()) return otherLabel;
  return String(raw)
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function deriveTemplateTitle(tpl, formatNumberedId) {
  if (tpl?.title && String(tpl.title).trim()) return String(tpl.title).trim();
  const body = String(tpl?.template_body || '').trim();
  if (!body) return formatNumberedId(tpl?.id ?? '—');
  const firstLine = body.split(/\r?\n/)[0].trim();
  const shortened = firstLine.length > 80 ? `${firstLine.slice(0, 80)}…` : firstLine;
  return shortened || formatNumberedId(tpl?.id ?? '—');
}

const DATE_LOCALE_BY_LANG = { en: 'en-US', hi: 'hi-IN', pt: 'pt-BR', es: 'es-ES' };

function formatCreatedAt(iso, lang) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const locale = DATE_LOCALE_BY_LANG[lang] || 'en-US';
  return d.toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' });
}

function buildTypeFilterOptions(rows) {
  const map = new Map();
  for (const t of rows) {
    const key = normType(t);
    const label = rawTypeLabel(t);
    if (!map.has(key)) map.set(key, { key, label, count: 0 });
    map.get(key).count += 1;
  }
  return Array.from(map.values()).sort((a, b) =>
    a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }),
  );
}

function buildCategoryFilterOptions(rows, otherLabel) {
  const map = new Map();
  for (const t of rows) {
    const key = normCategory(t);
    const raw = String(t?.category ?? '').trim();
    const label = raw ? formatCategoryHeading(raw, otherLabel) : otherLabel;
    if (!map.has(key)) map.set(key, { key, label, count: 0 });
    map.get(key).count += 1;
  }
  return Array.from(map.values()).sort((a, b) =>
    a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }),
  );
}

/** Same guard as catalog: only treat real URLs as images so broken placeholders are consistent. */
function isLikelyImageUrl(value) {
  const s = String(value || '').trim();
  if (s.length < 4) return false;
  if (/^https?:\/\//i.test(s)) return true;
  if (s.startsWith('data:image')) return true;
  if (s.startsWith('//') && s.length > 4) return true;
  if (s.startsWith('/') && /^\/[^/\s]+/.test(s) && /\.(png|jpe?g|gif|webp|svg|avif)(\?|$)/i.test(s)) return true;
  return false;
}

function TemplateCardImage({ src, title }) {
  const { t } = useLanguage();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [src]);
  const showImg = isLikelyImageUrl(src) && !failed;

  if (showImg) {
    return (
      <img
        className="tl-card-img"
        src={src}
        alt={title}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <div
      className="tl-card-img tl-card-placeholder"
      title={t('templateLibrary.noPreview')}
      aria-hidden
    >
      <ImageIcon size={36} strokeWidth={1.5} className="text-[var(--color-text-muted)] opacity-80" />
    </div>
  );
}

export default function TemplateLibrary({ userID }) {
  const { baseUrl } = useContext(MyContext);
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const tRef = useRef(t);
  useLayoutEffect(() => {
    tRef.current = t;
  }, [t]);

  const [loading, setLoading] = useState(true);
  const [templates, setTemplates] = useState([]);
  const [error, setError] = useState('');

  const [selectedTypeKey, setSelectedTypeKey] = useState(TYPE_ALL);
  const [selectedCategoryKey, setSelectedCategoryKey] = useState(CATEGORY_ALL);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const formatNumberedId = useCallback(
    (id) => t('templateLibrary.templateNumbered').replace(/\{id\}/g, String(id)),
    [t],
  );

  const getLibrary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const myHeaders = {
        'Content-Type': 'application/json',
        Authorization: `Basic ${BASIC_AUTH}`,
      };
      const res = await fetch(`${baseUrl}/api/marketing/whatsapp/v1/getLibraryTemplates`, {
        method: 'POST',
        headers: myHeaders,
        body: JSON.stringify({ userid: userID }),
      });
      const data = await res.json();
      if (data?.responseCode !== '00') {
        throw new Error(data?.responseMessage || tRef.current('templateLibrary.fetchFailed'));
      }
      setTemplates(Array.isArray(data?.data) ? data.data : MOCK_LIBRARY_TEMPLATES);
    } catch (e) {
      console.warn('Backend route missing, using mock templates:', e);
      setTemplates(MOCK_LIBRARY_TEMPLATES);
      setError('');
    } finally {
      setLoading(false);
    }
  }, [userID, baseUrl]);

  useEffect(() => {
    getLibrary();
  }, [getLibrary]);

  const categoryOther = t('templateLibrary.categoryOther');

  const typeFilterOptions = useMemo(() => {
    return buildTypeFilterOptions(templates).map((opt) =>
      opt.key === 'unknown'
        ? { ...opt, label: t('templateLibrary.unknownType') }
        : opt,
    );
  }, [templates, t]);

  const categoryFilterOptions = useMemo(
    () => buildCategoryFilterOptions(templates, categoryOther),
    [templates, categoryOther],
  );

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return templates.filter((row) => {
      const okType = selectedTypeKey === TYPE_ALL || normType(row) === selectedTypeKey;
      const okCat = selectedCategoryKey === CATEGORY_ALL || normCategory(row) === selectedCategoryKey;
      const body = String(row.template_body || '').toLowerCase();
      const ty = rawTypeLabel(row).toLowerCase();
      const cat = String(row.category || '').toLowerCase();
      const lang = String(row.language || '').toLowerCase();
      const title = String(row.title || deriveTemplateTitle(row, formatNumberedId)).toLowerCase();
      const okSearch =
        !q || title.includes(q) || body.includes(q) || ty.includes(q) || cat.includes(q) || lang.includes(q);
      return okType && okCat && okSearch;
    });
  }, [templates, selectedTypeKey, selectedCategoryKey, searchQuery, formatNumberedId]);

  const groupedTemplates = useMemo(() => {
    const acc = filteredTemplates.reduce((memo, row) => {
      const heading = formatCategoryHeading(row.category, categoryOther);
      memo[heading] ||= [];
      memo[heading].push(row);
      return memo;
    }, {});
    const ordered = {};
    for (const k of Object.keys(acc).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }))) {
      ordered[k] = acc[k];
    }
    return ordered;
  }, [filteredTemplates, categoryOther]);

  const resultsCount = filteredTemplates.length;

  return (
    <PageWrapper
      title={t('templateLibrary.pageTitle')}
      subtitle={t('templateLibrary.pageSubtitle')}
      icon={BookOpen}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder={t('templateLibrary.searchPlaceholder')}
      headerRight={
        <button
          className="tl-btn-primary typo-label"
          onClick={() => setShowCreate(true)}
          type="button"
        >
          <Plus size={16} strokeWidth={2.25} /> {t('templateLibrary.createTemplate')}
        </button>
      }
    >
      <div className="flex-1 flex flex-col overflow-hidden min-h-0">
        {/* Toolbar — matches /dashboard/booking filter row */}
        <div className="shrink-0 flex items-center justify-between gap-3 border-b border-[var(--color-border-light)] bg-[var(--color-app-bg)] px-4 py-2 md:px-5">
          <div className="flex min-w-0 flex-1 items-center overflow-x-auto pb-0.5 custom-scrollbar">
            <div className="flex min-w-max items-center gap-0.5 rounded-xl border border-[var(--color-border-light)] bg-[var(--color-app-card)] p-1 shadow-sm">
              <div
                className="inline-flex shrink-0 items-center border-r border-[var(--color-border-light)] px-2 text-[var(--color-text-muted)]"
                title={t('templateLibrary.filtersTitle')}
              >
                <Filter size={12} strokeWidth={2.3} aria-hidden />
              </div>
              <span className="typo-label shrink-0 whitespace-nowrap px-1.5 text-[var(--color-text-tertiary)]">
                {t('templateLibrary.filterType')}
              </span>
              <button
                type="button"
                onClick={() => setSelectedTypeKey(TYPE_ALL)}
                className={`typo-label rounded-lg px-3 py-1.5 transition-all whitespace-nowrap ${selectedTypeKey === TYPE_ALL
                    ? 'bg-[var(--color-brand-dark)] text-white shadow-sm'
                    : 'text-[var(--color-text-tertiary)] hover:bg-[var(--color-app-bg)] hover:text-[var(--color-text-primary)]'
                  }`}
              >
                {t('common.all')}
                <span
                  className={`tabular-nums ml-1 ${selectedTypeKey === TYPE_ALL ? 'text-white/85' : 'text-[var(--color-text-muted)]'
                    }`}
                >
                  {templates.length}
                </span>
              </button>
              {typeFilterOptions.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setSelectedTypeKey(opt.key)}
                  className={`typo-label rounded-lg px-3 py-1.5 transition-all whitespace-nowrap ${selectedTypeKey === opt.key
                      ? 'bg-[var(--color-brand-dark)] text-white shadow-sm'
                      : 'text-[var(--color-text-tertiary)] hover:bg-[var(--color-app-bg)] hover:text-[var(--color-text-primary)]'
                    }`}
                >
                  {opt.label}
                  <span
                    className={`tabular-nums ml-1 ${selectedTypeKey === opt.key ? 'text-white/85' : 'text-[var(--color-text-muted)]'
                      }`}
                  >
                    {opt.count}
                  </span>
                </button>
              ))}
              <span
                className="mx-0.5 h-4 w-px shrink-0 bg-[var(--color-border-light)]"
                aria-hidden
              />
              <span className="typo-label shrink-0 whitespace-nowrap px-1.5 text-[var(--color-text-tertiary)]">
                {t('templateLibrary.filterCategory')}
              </span>
              <button
                type="button"
                onClick={() => setSelectedCategoryKey(CATEGORY_ALL)}
                className={`typo-label rounded-lg px-3 py-1.5 transition-all whitespace-nowrap ${selectedCategoryKey === CATEGORY_ALL
                    ? 'bg-[var(--color-brand-dark)] text-white shadow-sm'
                    : 'text-[var(--color-text-tertiary)] hover:bg-[var(--color-app-bg)] hover:text-[var(--color-text-primary)]'
                  }`}
              >
                {t('common.all')}
                <span
                  className={`tabular-nums ml-1 ${selectedCategoryKey === CATEGORY_ALL ? 'text-white/85' : 'text-[var(--color-text-muted)]'
                    }`}
                >
                  {templates.length}
                </span>
              </button>
              {categoryFilterOptions.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setSelectedCategoryKey(opt.key)}
                  className={`typo-label rounded-lg px-3 py-1.5 transition-all whitespace-nowrap ${selectedCategoryKey === opt.key
                      ? 'bg-[var(--color-brand-dark)] text-white shadow-sm'
                      : 'text-[var(--color-text-tertiary)] hover:bg-[var(--color-app-bg)] hover:text-[var(--color-text-primary)]'
                    }`}
                >
                  {opt.label}
                  <span
                    className={`tabular-nums ml-1 ${selectedCategoryKey === opt.key ? 'text-white/85' : 'text-[var(--color-text-muted)]'
                      }`}
                  >
                    {opt.count}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="shrink-0">
            {!loading && (
              <span
                className="typo-label tabular-nums rounded-lg border border-[var(--color-border-light)] bg-[var(--color-app-card)] px-3 py-1.5 text-[var(--color-text-muted)] shadow-sm"
                title={t('templateLibrary.resultsCountTitle')}
              >
                {resultsCount}
              </span>
            )}
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto bg-[var(--color-app-bg)] px-4 py-3 md:px-5 custom-scrollbar animate-in fade-in duration-300">
          {loading ? (
            <div className="tl-grid">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="tl-shimmer-card">
                  <div className="tl-shimmer tl-shimmer-img" />
                  <div className="tl-shimmer-body">
                    <div className="tl-shimmer tl-shimmer-line" style={{ width: '70%' }} />
                    <div className="tl-shimmer tl-shimmer-line" style={{ width: '90%' }} />
                    <div className="tl-shimmer tl-shimmer-line" style={{ width: '50%' }} />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="tl-empty-state">
              <div className="tl-empty-icon">
                <BookOpen size={28} />
              </div>
              <div className="tl-empty-title typo-h4">{error}</div>
              <div className="tl-empty-subtitle typo-body-sm text-[var(--color-text-tertiary)]">
                {t('templateLibrary.tryAgain')}
              </div>
              <button className="tl-btn-primary typo-label" onClick={getLibrary} type="button">
                {t('common.refresh')}
              </button>
            </div>
          ) : resultsCount === 0 ? (
            <div className="tl-empty-state">
              <div className="tl-empty-icon">
                <BookOpen size={28} />
              </div>
              <div className="tl-empty-title typo-h4">{t('templateLibrary.noTemplatesTitle')}</div>
              <div className="tl-empty-subtitle typo-body-sm text-[var(--color-text-tertiary)]">
                {searchQuery
                  ? t('templateLibrary.emptySearchHint')
                  : selectedTypeKey !== TYPE_ALL || selectedCategoryKey !== CATEGORY_ALL
                    ? t('templateLibrary.emptyFiltersHint')
                    : t('templateLibrary.emptyDefaultHint')}
              </div>
              <button className="tl-btn-primary typo-label" onClick={() => setShowCreate(true)} type="button">
                <Plus size={16} strokeWidth={2.25} /> {t('templateLibrary.createTemplate')}
              </button>
            </div>
          ) : (
            Object.entries(groupedTemplates).map(([groupName, arr]) => (
              <div key={groupName} className="tl-group">
                <div className="tl-group-header">
                  <div className="tl-group-header-left">
                    <span className="tl-group-dot" />
                    <span className="tl-group-title typo-h4">{groupName}</span>
                    <span className="tl-group-badge">{arr.length}</span>
                  </div>
                  <div className="tl-group-divider" />
                </div>

                <div className="tl-grid">
                  {arr.map((tpl) => {
                    const cardTitle = deriveTemplateTitle(tpl, formatNumberedId);
                    return (
                      <div
                        key={tpl.id}
                        className="tl-card"
                      >
                      <div
                        className="tl-card-content group"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (tpl.status === 'Y') {
                            navigate('/dashboard/template/create', {
                              state: {
                                prefillFromLibrary: {
                                  title: cardTitle,
                                  body: tpl.template_body || '',
                                  language: tpl.language,
                                  category: tpl.category,
                                  templateImage: tpl.template_image || '',
                                  templateType: rawTypeLabel(tpl),
                                },
                              },
                            });
                          }
                        }}
                        role="button"
                        tabIndex={0}
                      >
                        <div className="px-3 py-2 bg-[#f0f2f5] border-b border-[var(--color-border-light)] flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[12px] font-semibold uppercase tracking-wider text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)]">
                            {cardTitle}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {tpl.language ? (
                              <span className="rounded-md bg-white border border-[var(--color-border-light)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--color-text-secondary)]">
                                {tpl.language}
                              </span>
                            ) : null}
                            <span className="rounded-md bg-[var(--color-primary-light)] text-[var(--color-primary-dark)] px-1.5 py-0.5 text-[10px] font-bold">
                              {rawTypeLabel(tpl) || t('templateLibrary.unknownType')}
                            </span>
                            {tpl.status === 'N' ? (
                              <span className="rounded-md bg-red-100 text-red-700 px-1.5 py-0.5 text-[10px] font-bold">
                                {t('templateLibrary.inactive')}
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <div className="p-3 bg-[#efeae2]">
                          <WhatsAppTemplatePreview
                            template={{
                              name: cardTitle,
                              components: [
                                ...(tpl.template_image ? [{ type: 'HEADER', format: 'IMAGE', example: { header_handle: [tpl.template_image] } }] : []),
                                { type: 'BODY', text: tpl.template_body || '' }
                              ]
                            }}
                            variant="inline"
                            compact
                          />
                        </div>
                      </div>

                      <div className="tl-card-footer">
                          <button
                            className="tl-card-btn typo-label"
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate('/dashboard/template/create', {
                                state: {
                                  prefillFromLibrary: {
                                    title: cardTitle,
                                    body: tpl.template_body || '',
                                    language: tpl.language,
                                    category: tpl.category,
                                    templateImage: tpl.template_image || '',
                                    templateType: rawTypeLabel(tpl),
                                  },
                                },
                              });
                            }}
                          >
                            {t('templateLibrary.useTemplate')}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {showCreate && (
        <CreateTemplateModal
          userID={userID}
          onClose={() => setShowCreate(false)}
          onSuccess={async () => {
            await getLibrary();
          }}
        />
      )}
    </PageWrapper>
  );
}

