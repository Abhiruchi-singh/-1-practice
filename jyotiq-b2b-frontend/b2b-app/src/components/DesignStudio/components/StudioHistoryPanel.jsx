import React from 'react';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from '../../../utils/dateFormatter.js';
import { ImageIcon, History } from 'lucide-react';
import { useDesignStudioT } from '../designStudioI18n';

const SkeletonItem = () => (
  <div className="flex items-center gap-3 animate-pulse">
    <div className="h-10 w-10 shrink-0 rounded-lg bg-[#e9edef]" />
    <div className="flex-1 space-y-1.5">
      <div className="h-3 w-3/4 rounded bg-[#e9edef]" />
      <div className="h-2.5 w-1/2 rounded bg-[#e9edef]" />
    </div>
  </div>
);

const StudioHistoryPanel = ({ threads = [], isLoading, error }) => {
  const tx = useDesignStudioT();
  const navigate = useNavigate();

  const threadLabel = (thread) => {
    const pillars = thread?.composed_template?.metadata?.brand_pillars;
    if (pillars?.segment_name) {
      return tx('campaignSuffix').replace('{name}', pillars.segment_name);
    }
    if (pillars?.industry) {
      return tx('templateSuffix').replace('{name}', pillars.industry);
    }
    return tx('generatedTemplateFallback');
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-semibold text-[#3b4a54]">{tx('studioHistory')}</span>
        <button
          type="button"
          onClick={() => navigate('/dashboard/ai-design-studio/history')}
          className="text-[11px] font-medium text-[#1d4ed8] hover:underline"
        >
          {tx('viewAll')}
        </button>
      </div>

      {/* Content */}
      {isLoading && (
        <div className="flex flex-col gap-3">
          {[1, 2, 3].map((i) => <SkeletonItem key={i} />)}
        </div>
      )}

      {!isLoading && error && (
        <p className="text-[11px] text-[#e53935]">{tx('failedToLoadHistory')}</p>
      )}

      {!isLoading && !error && threads.length === 0 && (
        <div className="flex flex-col items-center gap-2 py-4 text-center">
          <History size={20} className="text-[#c5d0da]" />
          <p className="text-[11px] text-[#8696a0]">{tx('noHistoryYet')}</p>
        </div>
      )}

      {!isLoading && !error && threads.length > 0 && (
        <div className="flex flex-col gap-2.5">
          {threads.slice(0, 5).map((thread) => (
            <div key={thread.threadUuid ?? thread.thread_uuid} className="flex items-center gap-3">
              {/* Thumbnail */}
              <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-[#f0f2f5] border border-[#e9edef] flex items-center justify-center">
                {thread.composed_template?.media?.url
                  ? <img
                      src={thread.composed_template.media.url}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  : <ImageIcon size={16} className="text-[#c5d0da]" />
                }
              </div>

              {/* Label + time */}
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] font-medium text-[#111b21]">
                  {threadLabel(thread)}
                </p>
                <p className="text-[10px] text-[#8696a0]">
                  {thread.created_at
                    ? tx('generatedAgo').replace(
                        '{time}',
                        formatDistanceToNow(new Date(thread.created_at), { addSuffix: true })
                      )
                    : tx('generatedRecently')}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default StudioHistoryPanel;
