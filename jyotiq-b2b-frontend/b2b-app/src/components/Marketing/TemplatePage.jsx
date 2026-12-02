import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  LayoutTemplate,
  MessageSquare,
  Mail,
  Smartphone,
  Loader2,
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  RefreshCw,
  FileText,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import marketingService from '../../services/marketingService';
import PageWrapper, { ActionBtn } from '../Layout/PageWrapper';
import { useLanguage } from '../../i18n';

// ── status config ─────────────────────────────────────────────────────────────
const STATUS = {
  APPROVED: {
    label: 'Approved',
    bg: 'bg-[#dbeafe]',
    text: 'text-[#1e40af]',
    dot: 'bg-[#1d4ed8]',
    icon: CheckCircle2,
  },
  PENDING: {
    label: 'Pending',
    bg: 'bg-[#fff8e1]',
    text: 'text-[#b45309]',
    dot: 'bg-[#f59e0b]',
    icon: Clock,
  },
  REJECTED: {
    label: 'Rejected',
    bg: 'bg-[#fdecea]',
    text: 'text-[#b91c1c]',
    dot: 'bg-[#f15c6d]',
    icon: XCircle,
  },
};

const getStatus = (s) => STATUS[s?.toUpperCase()] || STATUS.PENDING;

// ── category icon map ─────────────────────────────────────────────────────────
const CATEGORY_ICON = {
  MARKETING: { icon: MessageSquare, color: 'bg-[#dbeafe] text-[#1e40af]' },
  EMAIL:     { icon: Mail,          color: 'bg-[#e8f4fb] text-[#1f6f93]' },
  SMS:       { icon: Smartphone,    color: 'bg-[#fef3c7] text-[#92400e]' },
  UTILITY:   { icon: FileText,      color: 'bg-[#f3e8ff] text-[#7e22ce]' },
  DEFAULT:   { icon: LayoutTemplate, color: 'bg-[#f0f2f5] text-[#667781]' },
};

const getCategoryIcon = (cat) =>
  CATEGORY_ICON[(cat || '').toUpperCase()] || CATEGORY_ICON.DEFAULT;

const TemplatePage = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [templates, setTemplates]   = useState([]);
  const [loading, setLoading]       = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [refreshing, setRefreshing] = useState(false);

  const fetchTemplates = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      else setRefreshing(true);
      const data = await marketingService.getTemplates();
      if (data?.data) {
        setTemplates(data.data);
      } else if (data?.response?.data) {
        setTemplates(data.response.data);
      } else {
        // fallback demo data
        setTemplates([
          { id: 1, name: 'welcome_series',    category: 'MARKETING', language: 'en', status: 'APPROVED', components: [] },
          { id: 2, name: 'appointment_reminder', category: 'UTILITY', language: 'en', status: 'APPROVED', components: [] },
          { id: 3, name: 'review_request',    category: 'MARKETING', language: 'hi', status: 'PENDING',  components: [] },
          { id: 4, name: 'promo_blast',        category: 'MARKETING', language: 'en', status: 'APPROVED', components: [] },
          { id: 5, name: 'order_update',       category: 'UTILITY',  language: 'en', status: 'REJECTED', components: [] },
        ]);
      }
    } catch {
      console.error('Failed to fetch templates');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchTemplates(); }, []);

  const filtered = templates.filter((t) => {
    const matchSearch = (t.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                        (t.category || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = statusFilter === 'ALL' || (t.status || '').toUpperCase() === statusFilter;
    return matchSearch && matchStatus;
  });

  const counts = {
    ALL:      templates.length,
    APPROVED: templates.filter((t) => t.status?.toUpperCase() === 'APPROVED').length,
    PENDING:  templates.filter((t) => t.status?.toUpperCase() === 'PENDING').length,
    REJECTED: templates.filter((t) => t.status?.toUpperCase() === 'REJECTED').length,
  };

  const headerRight = (
    <div className="flex items-center gap-1.5">
      <ActionBtn onClick={() => fetchTemplates(true)} title="Refresh">
        <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
      </ActionBtn>
      <button
        onClick={() => navigate('/dashboard/template/create')}
        className="flex items-center gap-1.5 h-8 px-3 bg-[#1d4ed8] hover:bg-[#1e40af] text-white rounded-lg text-[12px] font-semibold transition-colors"
      >
        <Plus size={14} strokeWidth={2.5} />
        New Template
      </button>
    </div>
  );

  return (
    <PageWrapper
      title={t('marketing.templateTitle')}
      subtitle={loading ? 'Loading…' : `${templates.length} templates`}
      icon={LayoutTemplate}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder={t('common.searchPlaceholder')}
      headerRight={headerRight}
      contentClass="overflow-hidden"
    >
      <div className="flex flex-col h-full overflow-hidden">
        {/* Status filter tabs */}
        <div className="bg-white border-b border-[#e9edef] px-5 flex items-center gap-1">
          {[
            { key: 'ALL',      label: 'All' },
            { key: 'APPROVED', label: 'Approved' },
            { key: 'PENDING',  label: 'Pending' },
            { key: 'REJECTED', label: 'Rejected' },
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setStatusFilter(key)}
              className={`relative flex items-center gap-1.5 px-3 py-3 text-[13px] font-medium transition-colors border-b-2 ${
                statusFilter === key
                  ? 'text-[#1d4ed8] border-[#1d4ed8]'
                  : 'text-[#667781] border-transparent hover:text-[#111b21]'
              }`}
            >
              {label}
              <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                statusFilter === key ? 'bg-[#dbeafe] text-[#1e40af]' : 'bg-[#f0f2f5] text-[#667781]'
              }`}>{counts[key]}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 bg-[#f0f2f5]">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-full gap-3">
              <Loader2 size={32} className="text-[#1d4ed8] animate-spin" />
              <p className="text-[13px] text-[#667781] font-medium">Loading templates…</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-4">
              <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center shadow-sm">
                <Search size={28} className="text-[#aebac1]" />
              </div>
              <div className="text-center">
                <p className="text-[15px] font-semibold text-[#111b21]">No templates found</p>
                <p className="text-[13px] text-[#667781] mt-1">
                  {searchQuery ? 'Try a different search term' : 'Create your first template to get started'}
                </p>
              </div>
              {!searchQuery && (
                <button
                  onClick={() => navigate('/dashboard/template/create')}
                  className="flex items-center gap-2 bg-[#1d4ed8] hover:bg-[#1e40af] text-white px-5 py-2.5 rounded-xl text-[13px] font-semibold transition-colors"
                >
                  <Plus size={16} /> Create Template
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              <AnimatePresence>
                {filtered.map((template, index) => (
                  <TemplateCard key={template.id} template={template} index={index} />
                ))}
              </AnimatePresence>

              {/* Create new CTA card */}
              <motion.button
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: filtered.length * 0.04 }}
                onClick={() => navigate('/dashboard/template/create')}
                className="bg-white/60 border-2 border-dashed border-[#e9edef] rounded-2xl p-5 flex flex-col items-center justify-center gap-3 hover:border-[#1d4ed8] hover:bg-white transition-all group min-h-[160px]"
              >
                <div className="w-10 h-10 rounded-full bg-[#f0f2f5] group-hover:bg-[#dbeafe] flex items-center justify-center transition-colors">
                  <Plus size={20} className="text-[#aebac1] group-hover:text-[#1d4ed8] transition-colors" />
                </div>
                <span className="text-[13px] font-medium text-[#667781] group-hover:text-[#1d4ed8] transition-colors">
                  New Template
                </span>
              </motion.button>
            </div>
          )}
        </div>
      </div>
    </PageWrapper>
  );
};

// ── Template card ─────────────────────────────────────────────────────────────
const TemplateCard = ({ template, index }) => {
  const navigate = useNavigate();
  const status = getStatus(template.status);
  const StatusIcon = status.icon;
  const { icon: CategoryIcon, color: categoryColor } = getCategoryIcon(template.category);

  // extract preview text from components
  const components = (() => {
    try {
      return typeof template.components === 'string'
        ? JSON.parse(template.components)
        : template.components || [];
    } catch { return []; }
  })();
  const bodyText = components.find((c) => c.type === 'BODY')?.text || '';
  const hasButtons = components.some((c) => c.type === 'BUTTONS' || c.type === 'BUTTON');

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      onClick={() => navigate('/dashboard/template/create')}
      className="bg-white rounded-2xl border border-[#e9edef] shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer group overflow-hidden"
    >
      {/* Card header */}
      <div className="px-4 pt-4 pb-3 border-b border-[#f0f2f5]">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${categoryColor}`}>
            <CategoryIcon size={18} />
          </div>
          <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-semibold ${status.bg} ${status.text}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
            {status.label}
          </div>
        </div>

        <h3 className="text-[13px] font-semibold text-[#111b21] break-all leading-snug group-hover:text-[#1d4ed8] transition-colors">
          {template.name}
        </h3>
        <div className="flex items-center gap-2 mt-1.5">
          <span className="text-[10px] font-medium text-[#667781] bg-[#f0f2f5] px-2 py-0.5 rounded-full uppercase">
            {template.category || 'MARKETING'}
          </span>
          <span className="text-[10px] font-medium text-[#667781] bg-[#f0f2f5] px-2 py-0.5 rounded-full uppercase">
            {template.language || 'en'}
          </span>
        </div>
      </div>

      {/* Message preview (WhatsApp bubble style) */}
      <div className="px-4 py-3 bg-[#f0f2f5] mx-3 my-3 rounded-xl border border-[#e9edef] relative">
        {/* bubble tail */}
        <div className="absolute -left-[1px] top-3 w-0 h-0 border-t-[6px] border-t-transparent border-r-[6px] border-r-[#e9edef] border-b-[6px] border-b-transparent" />
        <div className="absolute left-0 top-3 w-0 h-0 border-t-[6px] border-t-transparent border-r-[6px] border-r-[#f0f2f5] border-b-[6px] border-b-transparent" />
        <p className="text-[11px] text-[#111b21] leading-relaxed line-clamp-3">
          {bodyText || 'No body content — click to preview the full template.'}
        </p>
        {hasButtons && (
          <div className="mt-2 pt-2 border-t border-[#e9edef]">
            <p className="text-[10px] text-[#1d4ed8] font-semibold">+ Button actions</p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 pb-3 flex items-center justify-between">
        <span className="text-[10px] text-[#aebac1]">
          {components.length} component{components.length !== 1 ? 's' : ''}
        </span>
        <span className="text-[11px] font-semibold text-[#667781] group-hover:text-[#1d4ed8] transition-colors">
          View →
        </span>
      </div>
    </motion.div>
  );
};

export default TemplatePage;
