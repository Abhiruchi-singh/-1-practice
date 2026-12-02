import { UserPlus } from 'lucide-react';
import Button from '../../ui/Button';

const ResultsToolbar = ({
  addableCount,
  selectedCount,
  onSelectAll,
  onDeselectAll,
  onAddSelected,
  onAddAll,
  bulkLoading,
  t,
}) => {
  if (!addableCount) return null;

  const allSelected = selectedCount > 0 && selectedCount === addableCount;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-3 p-3 bg-white border border-[#e9edef] rounded-xl">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={allSelected ? onDeselectAll : onSelectAll}
          disabled={bulkLoading}
          className="h-8 px-3 text-[11px] font-semibold text-[#1e40af] hover:bg-[#eff6ff] rounded-lg transition-colors disabled:opacity-50"
        >
          {allSelected ? t('deselectAll') : t('selectAll')}
        </button>
        {selectedCount > 0 && (
          <span className="text-[11px] text-[#667781]">
            {t('selectedCount', { count: selectedCount })}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {selectedCount > 0 && (
          <Button
            variant="primary"
            size="sm"
            loading={bulkLoading}
            onClick={onAddSelected}
            className="gap-1.5"
          >
            <UserPlus size={13} />
            {t('addSelected', { count: selectedCount })}
          </Button>
        )}
        <Button
          variant="secondary"
          size="sm"
          loading={bulkLoading}
          onClick={onAddAll}
          className="gap-1.5"
        >
          <UserPlus size={13} />
          {t('addAll', { count: addableCount })}
        </Button>
      </div>
    </div>
  );
};

export default ResultsToolbar;
