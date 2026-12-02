import { Building2, CheckCircle2, Globe, MapPin, Phone, Star, UserPlus } from 'lucide-react';
import Card from '../../ui/Card';
import Button from '../../ui/Button';
import EmptyState from '../../ui/EmptyState';

const PlaceCard = ({
  place,
  selected,
  added,
  adding,
  onToggleSelect,
  onAdd,
  t,
}) => {
  const websiteUrl = place.website
    ? (place.website.startsWith('http') ? place.website : `https://${place.website}`)
    : null;

  return (
    <Card variant="hover" padding="md" className={`h-full ${added ? 'ring-1 ring-[#86efac]' : ''}`}>
      <div className="flex items-start gap-3">
        {place.canAddToContacts && !added && (
          <label className="mt-1 flex shrink-0 cursor-pointer">
            <input
              type="checkbox"
              checked={selected}
              disabled={adding}
              onChange={() => onToggleSelect(place.id)}
              className="h-4 w-4 rounded border-[#cbd5e1] text-[#1d4ed8] focus:ring-[#93c5fd]"
            />
          </label>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className="w-9 h-9 rounded-xl bg-[#dbeafe] border border-[#bfdbfe] flex items-center justify-center shrink-0">
                <Building2 size={16} className="text-[#1e40af]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[13px] font-semibold text-[#111b21] truncate">
                  {place.name || t('unnamedPlace')}
                </h3>
                {place.rating && (
                  <p className="text-[11px] text-[#667781] flex items-center gap-1 mt-0.5">
                    <Star size={11} className="text-[#f59e0b]" fill="#f59e0b" />
                    {place.rating}
                    {place.ratingCount ? ` (${place.ratingCount})` : ''}
                  </p>
                )}
              </div>
            </div>

            {added && (
              <span className="inline-flex items-center gap-1 shrink-0 rounded-full bg-[#dcfce7] px-2 py-0.5 text-[10px] font-semibold text-[#15803d]">
                <CheckCircle2 size={11} />
                {t('added')}
              </span>
            )}
          </div>

          {place.address && (
            <p className="mt-3 flex items-start gap-1.5 text-[11px] text-[#54656f] leading-relaxed">
              <MapPin size={12} className="text-[#8696a0] mt-0.5 shrink-0" />
              <span>{place.address}</span>
            </p>
          )}

          <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-[#54656f]">
            {place.phone && (
              <span className="inline-flex items-center gap-1">
                <Phone size={11} className="text-[#8696a0]" />
                {place.phone}
              </span>
            )}
            {websiteUrl && (
              <a
                href={websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#1d4ed8] hover:underline"
              >
                <Globe size={11} />
                {t('website')}
              </a>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-[#e9edef] flex items-center justify-between gap-2">
            {!place.canAddToContacts ? (
              <p className="text-[11px] text-[#94a3b8]">{t('noPhone')}</p>
            ) : added ? (
              <p className="text-[11px] text-[#15803d] font-medium">{t('addedToList')}</p>
            ) : (
              <Button
                variant="primary"
                size="sm"
                loading={adding}
                onClick={() => onAdd(place)}
                className="gap-1.5"
              >
                <UserPlus size={13} />
                {t('addToContactList')}
              </Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};

const PlacesResultsList = ({
  places,
  hasSearched,
  loading,
  loadingMore = false,
  hasMore = false,
  onLoadMore,
  selectedIds,
  addedIds,
  addingIds,
  onToggleSelect,
  onAddPlace,
  t,
}) => {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#bfdbfe] border-t-[#1d4ed8] rounded-full animate-spin" />
          <p className="text-[12px] text-[#667781]">{t('searching')}</p>
        </div>
      </div>
    );
  }

  if (!hasSearched) {
    return (
      <EmptyState
        icon={Building2}
        title={t('emptyTitle')}
        description={t('emptyDescription')}
      />
    );
  }

  if (!places.length) {
    return (
      <EmptyState
        icon={MapPin}
        title={t('noResultsTitle')}
        description={t('noResultsDescription')}
      />
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {places.map((place, index) => (
          <PlaceCard
            key={place.id || `place-${index}`}
            place={place}
            selected={selectedIds.has(place.id)}
            added={addedIds.has(place.id)}
            adding={addingIds.has(place.id)}
            onToggleSelect={onToggleSelect}
            onAdd={onAddPlace}
            t={t}
          />
        ))}
      </div>

      {hasMore && (
        <div className="mt-5 flex justify-center">
          <Button
            type="button"
            variant="secondary"
            size="md"
            loading={loadingMore}
            disabled={loadingMore || loading}
            onClick={onLoadMore}
          >
            {loadingMore ? t('loadingMore') : t('loadMore')}
          </Button>
        </div>
      )}
    </>
  );
};

export default PlacesResultsList;
