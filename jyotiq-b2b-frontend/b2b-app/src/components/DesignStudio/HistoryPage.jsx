import React, { useState } from 'react';
import { History, ImageIcon, ChevronLeft, ChevronRight, ChevronDown, ChevronUp } from 'lucide-react';
import { formatDistanceToNow, formatDateTime } from '../../utils/dateFormatter.js';
import { AnimatePresence, motion } from 'framer-motion';
import PageWrapper from '../Layout/PageWrapper';
import useThreadHistory from './hooks/useThreadHistory';
import TemplatePreviewCard from './components/TemplatePreviewCard';
import { useDesignStudioT } from './designStudioI18n';

const STATUS_STYLES = {
  review:      { color: '#065f46', bg: '#d1fae5' },
  generating:  { color: '#92400e', bg: '#fef3c7' },
  pending:     { color: '#1e40af', bg: '#dbeafe' },
  clarifying:  { color: '#5b21b6', bg: '#ede9fe' },
  failed:      { color: '#991b1b', bg: '#fee2e2' },
};

const HistoryPage = () => {
  const tx = useDesignStudioT();
  const { threads, currentPage, totalPages, isLoading, error, loadPage } = useThreadHistory({
    limit: 10,
    autoFetch: true,
  });

  const [expandedId, setExpandedId] = useState(null);

  const toggleExpand = (id) => setExpandedId((prev) => (prev === id ? null : id));

  const threadId = (t) => t.threadUuid ?? t.thread_uuid ?? t.id;

  const statusLabel = {
    review: tx('statusCompleted'),
    generating: tx('statusGenerating'),
    pending: tx('statusPending'),
    clarifying: tx('statusNeedsInput'),
    failed: tx('statusFailed'),
  };

  const scenarioLabel = {
    prompt: tx('scenarioPrompt'),
    image_prompt: tx('scenarioImagePrompt'),
    draft: tx('scenarioEnhance'),
  };

  return (
    <PageWrapper
      icon={History}
      title={tx('historyPageTitle')}
      subtitle={tx('historyPageSubtitle')}
      iconWrapperClassName="bg-[#f5f3ff]"
      iconProps={{ className: 'text-[#7C5CFC]' }}
      contentClass="overflow-y-auto"
    >
      <div className="mx-auto max-w-3xl space-y-4 px-6 py-6">

        {isLoading && (
          <div className="flex flex-col gap-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex animate-pulse items-center gap-4 rounded-2xl border border-[#e9edef] bg-white p-4">
                <div className="h-14 w-14 shrink-0 rounded-xl bg-[#e9edef]" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-2/3 rounded bg-[#e9edef]" />
                  <div className="h-2.5 w-1/3 rounded bg-[#e9edef]" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!isLoading && error && (
          <div className="rounded-xl bg-[#fdecea] p-4 text-[13px] text-[#e53935]">{error}</div>
        )}

        {!isLoading && !error && threads.length === 0 && (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <History size={36} className="text-[#c5d0da]" />
            <p className="text-[15px] font-semibold text-[#3b4a54]">{tx('emptyHistoryTitle')}</p>
            <p className="text-[13px] text-[#8696a0]">{tx('emptyHistoryDesc')}</p>
          </div>
        )}

        {!isLoading && !error && threads.map((thread) => {
          const id = threadId(thread);
          const isExpanded = expandedId === id;
          const style = STATUS_STYLES[thread.status] ?? STATUS_STYLES.pending;
          const chipLabel = statusLabel[thread.status] ?? statusLabel.pending;
          const scenario = scenarioLabel[thread.input_type ?? thread.scenario_type] ?? tx('scenarioTemplate');

          return (
            <div
              key={id}
              className="overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-[0_1px_3px_rgba(11,20,26,0.06)] transition-shadow hover:shadow-[0_4px_16px_rgba(11,20,26,0.10)]"
            >
              {/* Row */}
              <button
                type="button"
                onClick={() => toggleExpand(id)}
                className="flex w-full items-center gap-4 p-4 text-left"
              >
                {/* Thumbnail */}
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#e9edef] bg-[#f0f2f5] flex items-center justify-center">
                  {thread.composed_template?.media?.url
                    ? <img src={thread.composed_template.media.url} alt="" className="h-full w-full object-cover" />
                    : <ImageIcon size={18} className="text-[#c5d0da]" />
                  }
                </div>

                {/* Info */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[13px] font-semibold text-[#111b21] truncate">
                      {thread.composed_template?.body
                        ? thread.composed_template.body.slice(0, 50) + (thread.composed_template.body.length > 50 ? '…' : '')
                        : tx('scenarioTemplate')}
                    </span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0"
                      style={{ background: style.bg, color: style.color }}
                    >
                      {chipLabel}
                    </span>
                    <span className="rounded-full bg-[#f0f2f5] px-2 py-0.5 text-[10px] text-[#667781] shrink-0">
                      {scenario}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#8696a0]">
                    {thread.created_at
                      ? `${formatDateTime(thread.created_at)} · ${formatDistanceToNow(thread.created_at)}`
                      : tx('dateUnknown')}
                  </p>
                </div>

                {/* Expand toggle */}
                <span className="text-[#8696a0]">
                  {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </span>
              </button>

              {/* Expanded preview */}
              <AnimatePresence initial={false}>
                {isExpanded && thread.composed_template && (
                  <motion.div
                    key="expanded"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: 'easeInOut' }}
                    className="overflow-hidden border-t border-[#f0f2f5]"
                  >
                    <div className="p-5">
                      <TemplatePreviewCard template={thread.composed_template} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => loadPage(currentPage - 1)}
              disabled={currentPage <= 1}
              className="flex items-center gap-1 rounded-lg border border-[#e9edef] px-3 py-2 text-[12px] font-medium text-[#3b4a54] disabled:opacity-40 hover:bg-[#f0f2f5]"
            >
              <ChevronLeft size={14} /> {tx('previous')}
            </button>
            <span className="text-[12px] text-[#667781]">
              {tx('pageOf')
                .replace('{current}', String(currentPage))
                .replace('{total}', String(totalPages))}
            </span>
            <button
              type="button"
              onClick={() => loadPage(currentPage + 1)}
              disabled={currentPage >= totalPages}
              className="flex items-center gap-1 rounded-lg border border-[#e9edef] px-3 py-2 text-[12px] font-medium text-[#3b4a54] disabled:opacity-40 hover:bg-[#f0f2f5]"
            >
              {tx('next')} <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>
    </PageWrapper>
  );
};

export default HistoryPage;
