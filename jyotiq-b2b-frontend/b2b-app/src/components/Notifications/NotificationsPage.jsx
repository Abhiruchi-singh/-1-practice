import React, { useEffect, useMemo, useState } from 'react';
import { CheckCheck, Search, Bell, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { SubPageWrapper, Avatar, brandScale } from '../ui';
import notificationService from '../../services/notificationService';
import bookingService, { findBookingRowById } from '../../services/bookingService';

function pickId(n) {
  return n?.id ?? n?.notification_id ?? n?.notificationId ?? n?.notificationID ?? n?._id;
}

function pickSeen(n) {
  return Boolean(n?.isSeen ?? n?.is_seen ?? n?.seen ?? n?.is_read ?? n?.read);
}

function pickTitle(n) {
  return (
    n?.title ??
    n?.heading ??
    n?.subject ??
    n?.event ??
    'Notification'
  );
}

function pickBody(n) {
  return (
    n?.message ??
    n?.body ??
    n?.description ??
    n?.text ??
    ''
  );
}

function pickCreatedAt(n) {
  return n?.createdAt ?? n?.created_at ?? n?.created_on ?? n?.createdOn ?? n?.timestamp ?? n?.time;
}

function formatWhen(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(undefined, {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

const NotificationsPage = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const [limit] = useState(20);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((n) => {
      const hay = `${pickTitle(n)} ${pickBody(n)}`.toLowerCase();
      return hay.includes(q);
    });
  }, [items, query]);

  const syncUnreadCount = async () => {
    const res = await notificationService.fetchUnreadCount();
    const count =
      res?.data?.unreadCount ??
      0;
    setUnreadCount(Number(count) || 0);
  };

  const loadPage = async ({ nextOffset, replace } = { nextOffset: 0, replace: true }) => {
    try {
      setError('');
      if (replace) setLoading(true);
      else setLoadingMore(true);

      const res = await notificationService.fetchMyNotifications({ limit, offset: nextOffset });

      if (res?.notModified) {
        await syncUnreadCount();
        return;
      }

      const list = res?.data?.notifications ?? [];

      const arr = Array.isArray(list) ? list : [];

      setItems((prev) => (replace ? arr : [...prev, ...arr]));
      setOffset(nextOffset);

      // If API does not tell total, infer from page size.
      setHasMore(arr.length >= limit);

      // List API already returns unreadCount, keep it aligned.
      if (res?.data?.unreadCount !== undefined) {
        setUnreadCount(Number(res.data.unreadCount) || 0);
      } else {
        await syncUnreadCount();
      }

    } catch (e) {
      setError(e?.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    loadPage({ nextOffset: 0, replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRefresh = async () => {
    await loadPage({ nextOffset: 0, replace: true });
  };

  const handleLoadMore = async () => {
    if (!hasMore || loadingMore) return;
    await loadPage({ nextOffset: offset + limit, replace: false });
  };

  const handleSeen = async (n) => {
    const id = pickId(n);
    if (!id) return;
    if (pickSeen(n)) return;

    // optimistic update
    setItems((prev) =>
      prev.map((x) => (pickId(x) === id ? { ...x, isSeen: true, seenAt: new Date().toISOString() } : x)),
    );
    setUnreadCount((c) => Math.max(0, c - 1));

    try {
      await notificationService.markNotificationSeen(id);
      await syncUnreadCount();
    } catch {
      // revert on failure
      setItems((prev) =>
        prev.map((x) => (pickId(x) === id ? { ...x, isSeen: false, seenAt: null } : x)),
      );
      await syncUnreadCount();
    }
  };

  const openNotification = async (n) => {
    const actionUrl = typeof n?.actionUrl === 'string' ? n.actionUrl.trim() : '';
    const parseBookingIdFromActionUrl = (url) => {
      if (!url) return null;
      const m = url.match(/^\/bookings\/(\d+)(?:\/)?$/);
      if (!m) return null;
      const id = Number(m[1]);
      return Number.isFinite(id) ? id : null;
    };
    const bookingId = n?.metadata?.bookingId ?? parseBookingIdFromActionUrl(actionUrl);

    // SESSION notification: open existing SessionDetails properly (expects route state booking)
    if (bookingId != null && bookingId !== '') {
      try {
        const res = await bookingService.fetchAppointments();
        if (res?.status === 0 && res?.data?.bookings) {
          const row = findBookingRowById(res.data.bookings, bookingId);
          if (row) {
            navigate('/dashboard/details', { state: { booking: row } });
            return;
          }
        }
      } catch {
        // fall through to actionUrl
      }
    }

    // Avoid navigating to "/bookings/:id" (route doesn't exist here -> blank screen)
    if (actionUrl && !actionUrl.startsWith('/bookings/')) {
      navigate(actionUrl);
      return;
    }

    navigate('/dashboard/booking');
  };

  return (
    <SubPageWrapper variant="warm" maxWidth="max-w-[1200px]" className="!pt-4">
      <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-4 min-h-[calc(100vh-7rem)]">
        {/* Left rail (WhatsApp-inspired list) */}
        <div className="bg-white rounded-3xl border border-[#dbe3ee] shadow-[0_18px_44px_-28px_rgba(15,23,42,0.35)] overflow-hidden">
          <div
            className="px-4 py-3 border-b border-[#e6edf7]"
            style={{
              background: `linear-gradient(180deg, ${brandScale.soft} 0%, #ffffff 70%)`,
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-9 h-9 rounded-2xl flex items-center justify-center border"
                  style={{
                    backgroundColor: brandScale.light,
                    borderColor: brandScale.border,
                  }}
                >
                  <Bell size={16} style={{ color: brandScale.dark }} />
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] font-black tracking-tight text-slate-900 leading-tight">
                    Notifications
                  </p>
                  <p className="text-[10px] font-semibold text-slate-500 leading-tight">
                    {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
                  </p>
                </div>
              </div>

              <button
                onClick={handleRefresh}
                className="h-9 px-3 rounded-2xl bg-white border border-[#dbe3ee] text-slate-700 hover:bg-slate-50 active:scale-[0.99] transition-all flex items-center gap-2"
                title="Refresh"
              >
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                <span className="text-[11px] font-bold">Refresh</span>
              </button>
            </div>

            <div className="mt-3">
              <div className="flex items-center gap-2 bg-[#f1f5f9] border border-[#e2e8f0] rounded-2xl px-3 py-2">
                <Search size={14} className="text-slate-500" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search notifications…"
                  className="bg-transparent outline-none w-full text-[12px] font-semibold text-slate-800 placeholder:text-slate-500"
                />
              </div>
            </div>
          </div>

          <div className="max-h-[calc(100vh-15rem)] overflow-y-auto custom-scrollbar">
            {loading ? (
              <div className="p-4">
                <div className="h-10 bg-slate-100 rounded-2xl animate-pulse" />
                <div className="h-10 bg-slate-100 rounded-2xl animate-pulse mt-3" />
                <div className="h-10 bg-slate-100 rounded-2xl animate-pulse mt-3" />
              </div>
            ) : error ? (
              <div className="p-4">
                <div className="bg-rose-50 border border-rose-100 rounded-2xl p-4">
                  <p className="text-[12px] font-bold text-rose-700">Failed to load</p>
                  <p className="text-[11px] font-semibold text-rose-600 mt-1">{error}</p>
                </div>
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-6 text-center">
                <div className="w-14 h-14 rounded-3xl bg-slate-100 mx-auto flex items-center justify-center">
                  <CheckCheck size={20} className="text-slate-500" />
                </div>
                <p className="mt-3 text-[12px] font-black text-slate-900">No notifications</p>
                <p className="mt-1 text-[11px] font-semibold text-slate-500">
                  {query ? 'Try a different search.' : 'You’ll see updates here.'}
                </p>
              </div>
            ) : (
              <div className="p-2">
                {filtered.map((n) => {
                  const id = pickId(n);
                  const seen = pickSeen(n);
                  const title = pickTitle(n);
                  const body = pickBody(n);
                  const when = formatWhen(pickCreatedAt(n));

                  return (
                    <button
                      key={id ?? `${title}-${when}-${Math.random()}`}
                      onClick={async () => {
                        await handleSeen(n);
                        await openNotification(n);
                      }}
                      className={`w-full text-left flex items-start gap-3 px-3 py-3 rounded-2xl transition-all border ${
                        seen
                          ? 'bg-white border-transparent hover:bg-slate-50'
                          : 'bg-[#eff6ff] border-[#dbeafe] hover:bg-[#eaf2ff]'
                      }`}
                    >
                      <Avatar name={title} size="sm" className="mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-[12px] font-black text-slate-900 truncate">
                            {title}
                          </p>
                          <div className="flex items-center gap-2 shrink-0">
                            {!seen && (
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: brandScale.DEFAULT }}
                              />
                            )}
                            {when && (
                              <span className="text-[10px] font-bold text-slate-500">
                                {when}
                              </span>
                            )}
                          </div>
                        </div>
                        {body ? (
                          <p className="text-[11px] font-semibold text-slate-600 mt-1 line-clamp-2">
                            {body}
                          </p>
                        ) : (
                          <p className="text-[11px] font-semibold text-slate-500 mt-1">
                            Tap to mark as seen
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}

                {hasMore && (
                  <div className="p-2">
                    <button
                      onClick={handleLoadMore}
                      disabled={loadingMore}
                      className="w-full h-10 rounded-2xl bg-white border border-[#dbe3ee] hover:bg-slate-50 transition-all text-[12px] font-black text-slate-800 disabled:opacity-60"
                    >
                      {loadingMore ? 'Loading…' : 'Load more'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right preview panel (lightweight, WhatsApp-like empty/intro) */}
        <div className="hidden lg:flex bg-white rounded-3xl border border-[#dbe3ee] shadow-[0_18px_44px_-28px_rgba(15,23,42,0.35)] overflow-hidden">
          <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
            <div
              className="w-20 h-20 rounded-[28px] flex items-center justify-center border"
              style={{
                backgroundColor: brandScale.soft,
                borderColor: brandScale.border,
              }}
            >
              <CheckCheck size={28} style={{ color: brandScale.DEFAULT }} />
            </div>
            <p className="mt-5 text-[14px] font-black text-slate-900">
              Keep track of updates
            </p>
            <p className="mt-2 text-[12px] font-semibold text-slate-500 max-w-sm leading-relaxed">
              Click a notification on the left to mark it as seen. Unread items are highlighted using your brand color.
            </p>
          </div>
        </div>
      </div>
    </SubPageWrapper>
  );
};

export default NotificationsPage;

