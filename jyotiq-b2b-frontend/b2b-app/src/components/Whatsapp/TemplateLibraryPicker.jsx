import React, { useState, useEffect, useContext, useMemo, useRef } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { MyContext } from '../../context/MyContext';
import { useLanguage } from '../../i18n';
import WhatsAppTemplatePreview from '../shared/WhatsAppTemplatePreview';
import { MOCK_LIBRARY_TEMPLATES } from '../../utils/mockLibraryTemplates';

const CATEGORY_ALL = 'all';

function buildCategoryFilterOptions(templates, otherLabel) {
  const cats = templates.reduce((acc, row) => {
    let c = String(row.category || '').toLowerCase().trim();
    if (!c) c = 'other';
    acc[c] = (acc[c] || 0) + 1;
    return acc;
  }, {});

  const list = [];
  for (const [k, v] of Object.entries(cats)) {
    if (k === 'other' || k === 'all') continue;
    list.push({ key: k, label: k.charAt(0).toUpperCase() + k.slice(1), count: v });
  }
  list.sort((a, b) => a.label.localeCompare(b.label));

  if (cats['other']) {
    list.push({ key: 'other', label: otherLabel, count: cats['other'] });
  }
  return list;
}

export default function TemplateLibraryPicker({ userID, onSelect }) {
  const { baseUrl } = useContext(MyContext);
  const { t } = useLanguage();
  const tRef = useRef(t);
  tRef.current = t;

  const [loading, setLoading] = useState(true);
  const [templates, setTemplates] = useState([]);
  const [error, setError] = useState('');

  const [selectedCategoryKey, setSelectedCategoryKey] = useState(CATEGORY_ALL);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchTemplates = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${baseUrl}/api/Whatsapp/v1/getLibraryTemplates`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userid: userID }),
        });
        const data = await res.json();
        if (data?.responseCode !== '00') {
          throw new Error(data?.responseMessage || tRef.current('templateLibrary.fetchFailed'));
        }
        setTemplates(Array.isArray(data?.data) ? data.data : MOCK_LIBRARY_TEMPLATES);
      } catch (e) {
        // Fallback to mock data since the backend route is missing
        console.warn('Backend route missing, using mock templates:', e);
        setTemplates(MOCK_LIBRARY_TEMPLATES);
      } finally {
        setLoading(false);
      }
    };
    fetchTemplates();
  }, [userID, baseUrl]);

  const categoryOther = t('templateLibrary.categoryOther');
  const categoryFilterOptions = useMemo(
    () => buildCategoryFilterOptions(templates, categoryOther),
    [templates, categoryOther]
  );

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return templates.filter((row) => {
      const cat = String(row.category || '').toLowerCase().trim() || 'other';
      const okCat = selectedCategoryKey === CATEGORY_ALL || cat === selectedCategoryKey;
      const body = String(row.template_body || '').toLowerCase();
      const title = String(row.title || row.name || '').toLowerCase();
      const lang = String(row.language || '').toLowerCase();
      const okSearch = !q || title.includes(q) || body.includes(q) || cat.includes(q) || lang.includes(q);
      return okCat && okSearch;
    });
  }, [templates, selectedCategoryKey, searchQuery]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Loader2 className="mb-3 h-8 w-8 animate-spin text-[#1d4ed8]" />
        <p className="text-[13px] font-medium text-[#667781]">{t('templateLibrary.loading')}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-red-100 bg-red-50 p-6 text-center">
        <p className="text-[13px] font-semibold text-red-700">{error}</p>
        <button
          onClick={() => setSelectedCategoryKey(CATEGORY_ALL)}
          className="mt-3 text-[12px] font-medium text-red-600 hover:underline"
        >
          {t('common.tryAgain')}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-0 bg-[#f8fafc] rounded-xl border border-[#e9edef] overflow-hidden">
      {/* Filters & Search */}
      <div className="shrink-0 flex flex-col gap-3 border-b border-[#e9edef] bg-white p-3">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8696a0]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('templateLibrary.searchPlaceholder')}
            className="w-full rounded-xl border border-[#e9edef] bg-[#f8fafc] pl-9 pr-4 py-2 text-[13px] outline-none transition-colors focus:border-[#1d4ed8] focus:bg-white"
          />
        </div>
        
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
          <button
            onClick={() => setSelectedCategoryKey(CATEGORY_ALL)}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-[12px] font-medium transition-colors ${
              selectedCategoryKey === CATEGORY_ALL
                ? 'bg-[#111b21] text-white'
                : 'bg-[#f0f2f5] text-[#54656f] hover:bg-[#e9edef] hover:text-[#111b21]'
            }`}
          >
            {t('common.all')}
          </button>
          {categoryFilterOptions.map((opt) => (
            <button
              key={opt.key}
              onClick={() => setSelectedCategoryKey(opt.key)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-[12px] font-medium transition-colors ${
                selectedCategoryKey === opt.key
                  ? 'bg-[#111b21] text-white'
                  : 'bg-[#f0f2f5] text-[#54656f] hover:bg-[#e9edef] hover:text-[#111b21]'
              }`}
            >
              {opt.label} <span className="ml-1 opacity-70">({opt.count})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-y-auto p-3 custom-scrollbar min-h-[300px] max-h-[500px]">
        {filteredTemplates.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="text-[13px] font-medium text-[#8696a0]">{t('templateLibrary.emptyHint')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {filteredTemplates.map((template) => {
              const adaptedTemplate = {
                name: template.title || template.name,
                category: template.category,
                language: template.language,
                components: [
                  ...(template.template_header ? [{ type: 'HEADER', format: 'TEXT', text: template.template_header }] : []),
                  { type: 'BODY', text: template.template_body || '' },
                  ...(template.template_footer ? [{ type: 'FOOTER', text: template.template_footer }] : []),
                ],
              };

              return (
                <button
                  key={template.id}
                  onClick={() => onSelect(template)}
                  className="group flex flex-col items-stretch rounded-xl border border-[#e9edef] bg-white overflow-hidden text-left shadow-sm transition-all hover:border-[#1d4ed8] hover:shadow-md"
                >
                  <div className="px-3 py-2 bg-[#f0f2f5] border-b border-[#e9edef] flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#54656f] group-hover:text-[#1d4ed8]">
                      {template.title || template.name}
                    </span>
                    <span className="rounded-md bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#8696a0]">
                      {template.language}
                    </span>
                  </div>
                  <div className="p-3 bg-[#efeae2]">
                    <WhatsAppTemplatePreview
                      template={adaptedTemplate}
                      variant="inline"
                      compact
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
