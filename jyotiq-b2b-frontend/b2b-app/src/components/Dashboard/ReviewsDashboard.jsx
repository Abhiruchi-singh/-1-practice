import React, { useState, useEffect, useCallback, useMemo, useId } from "react";
import { useNavigate } from "react-router-dom";
import { getReviews } from "../../services/reviewService";
import { Star, MessageSquare, Mail, TrendingUp, Filter, RefreshCw } from "lucide-react";
import PageWrapper, { ActionBtn } from "../Layout/PageWrapper";
import { StatCard, Card, Badge, Avatar, PageSection } from "../ui";
import { useLanguage } from "../../i18n/LanguageContext";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { getAuthItem } from "../../utils/authSessionStorage.js";

const chartData = [
  { name: "JAN", rating: 2.8 },
  { name: "FEB", rating: 3.2 },
  { name: "MAR", rating: 3.0 },
  { name: "APR", rating: 4.1 },
  { name: "MAY", rating: 4.5 },
  { name: "JUN", rating: 4.4 },
  { name: "JUL", rating: 4.8 },
];

const Stars = ({ rating = 0, size = 10 }) => (
  <div className="flex gap-0.5">
    {[...Array(5)].map((_, i) => (
      <Star key={i} size={size}
        fill={i < Math.round(rating) ? '#f59e0b' : 'transparent'}
        className={i < Math.round(rating) ? 'text-amber-400' : 'text-[#e9edef]'}
      />
    ))}
  </div>
);

const ReviewItem = ({ name, date, text, status, rating }) => {
  const statusVariant =
    status === 'APPROVED' ? 'success' :
    status === 'PENDING'  ? 'warning' :
    status === 'REJECTED' ? 'danger'  : 'neutral';

  return (
    <div className="border-b border-[#f0f2f5] py-3.5 last:border-0">
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={name} size="md" />
          <div className="min-w-0">
            <h4 className="truncate text-[13px] font-semibold leading-tight text-[#111b21]">{name}</h4>
            <Stars rating={rating} size={10} />
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge variant={statusVariant} size="sm">{status}</Badge>
          <span className="text-[11px] font-medium text-[#8696a0]">{date}</span>
        </div>
      </div>
      {text && (
        <p className="text-[12.5px] leading-relaxed text-[#3b4a54] line-clamp-2">
          &ldquo;{text}&rdquo;
        </p>
      )}
    </div>
  );
};

const ReviewsDashboard = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const chartGradientId = `ratingGrad-${useId().replace(/:/g, "")}`;
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState("0.0");
  const [newReviewsCount, setNewReviewsCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchReviewsData = useCallback(async () => {
    try {
      const business = getAuthItem("business");
      const parsedBusiness = business ? JSON.parse(business) : null;
      const tenantId = parsedBusiness ? parsedBusiness.id : null;
      const response = await getReviews(tenantId);
      if (response && response.responseCode === "00") {
        const payload = response.data || [];
        const sortedData = [...payload].sort(
          (a, b) => new Date(b.created_at) - new Date(a.created_at),
        );
        setReviews(sortedData);
        if (payload.length > 0) {
          const sum = payload.reduce((acc, curr) => acc + curr.rating, 0);
          setAverageRating((sum / payload.length).toFixed(1));
        } else {
          setAverageRating("0.0");
        }
        const newCount = payload.filter((r) => r.review_status === "PENDING").length;
        setNewReviewsCount(newCount > 0 ? newCount : payload.length);
      }
    } catch (error) {
      console.error("Failed to fetch reviews:", error);
    }
  }, []);

  useEffect(() => { fetchReviewsData(); }, [fetchReviewsData]);

  const filteredReviews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return reviews;
    return reviews.filter((review) => {
      const name   = (review.reviewer_name || `User ${review.reviewer_user_id}` || "").toLowerCase();
      const text   = (review.review_text || "").toLowerCase();
      const title  = (review.title || "").toLowerCase();
      const status = (review.review_status || "").toLowerCase();
      return name.includes(q) || text.includes(q) || title.includes(q) || status.includes(q);
    });
  }, [reviews, searchQuery]);

  const displayedReviews = filteredReviews.slice(0, 5);

  return (
    <PageWrapper
      title={t('reviews.dashboardTitle')}
      subtitle={reviews.length
        ? `${reviews.length} ${t('reviews.totalDotAvg')} ${averageRating} / 5`
        : t('reviews.glanceSubtitle')}
      icon={Star}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder={t('reviews.searchPlaceholder')}
      headerRight={
        <>
          <ActionBtn onClick={fetchReviewsData} title={t('common.refresh')}>
            <RefreshCw size={16} />
          </ActionBtn>
          <button
            type="button"
            onClick={() => navigate("/dashboard/request-flow")}
            className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#1d4ed8] px-4 text-[12px] font-semibold text-white transition-colors hover:bg-[#1e40af]"
          >
            <TrendingUp size={14} />
            {t('reviews.requestReview')}
          </button>
        </>
      }
      contentClass="min-h-0"
    >
      <PageSection>
        {/* KPI strip */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard icon={Star}          label={t('reviews.averageRating')} value={`${averageRating} / 5.0`} trend="+0.2 this month" accent="amber" />
          <StatCard icon={MessageSquare} label={t('reviews.newReviews')}    value={newReviewsCount.toString()} subtext={t('reviews.thisWeek')} accent="brand" />
          <StatCard icon={Mail}          label={t('reviews.requestsSent')}  value={newReviewsCount.toString()} subtext={t('reviews.pendingResponse')} accent="blue" />
          <StatCard icon={TrendingUp}    label={t('reviews.responseRate')}  value="100%" subtext={t('reviews.allTime')} accent="brand" />
        </div>

        {/* Chart + Recent Reviews */}
        <div className="flex flex-col gap-3 lg:flex-row">

          {/* Ratings trend chart */}
          <Card padding="lg" className="w-full lg:w-1/2 flex flex-col">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between shrink-0">
              <div>
                <h2 className="text-[15px] font-semibold text-[#111b21]">{t('reviews.ratingsTrend')}</h2>
                <p className="text-[11px] text-[#667781]">{t('reviews.monthlyAvgNote')}</p>
              </div>
              <div className="flex shrink-0 gap-1 rounded-xl bg-[#f0f2f5] p-1">
                <button type="button" className="rounded-lg bg-white px-3 py-1.5 text-[10px] font-semibold text-[#1e40af] shadow-sm ring-1 ring-[#e9edef]">
                  {t('reviews.sixMonths')}
                </button>
                <button type="button" className="rounded-lg px-3 py-1.5 text-[10px] font-semibold text-[#667781] hover:text-[#111b21]">
                  {t('reviews.oneYear')}
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-[260px] sm:min-h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id={chartGradientId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#1d4ed8" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e9edef" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#8696a0", fontSize: 11, fontWeight: 500 }} dy={10} />
                  <YAxis hide domain={[0, 5]} />
                  <Tooltip
                    contentStyle={{ borderRadius: "12px", border: "1px solid #e9edef", boxShadow: "0 8px 24px -12px rgba(0,0,0,0.2)" }}
                    cursor={{ stroke: "#1d4ed8", strokeWidth: 2, strokeDasharray: "4 4" }}
                  />
                  <Area
                    type="monotone" dataKey="rating"
                    stroke="#1d4ed8" strokeWidth={3}
                    fillOpacity={1} fill={`url(#${chartGradientId})`}
                    dot={{ r: 5, fill: "#fff", stroke: "#1d4ed8", strokeWidth: 2 }}
                    activeDot={{ r: 7, fill: "#1d4ed8", stroke: "#fff", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 flex shrink-0 flex-wrap items-center justify-center gap-6 border-t border-[#f0f2f5] pt-4">
              <div className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full bg-[#1d4ed8]" />
                <span className="text-[10px] font-medium text-[#8696a0]">{t('reviews.avgPerformance')}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full bg-[#93c5fd]" />
                <span className="text-[10px] font-medium text-[#8696a0]">{t('reviews.projection')}</span>
              </div>
            </div>
          </Card>

          {/* Recent reviews list */}
          <Card padding="lg" className="w-full lg:w-1/2 flex flex-col min-h-0">
            <div className="mb-3 flex items-center justify-between gap-2 shrink-0">
              <h2 className="text-[15px] font-semibold text-[#111b21]">{t('reviews.recentReviews')}</h2>
              <button type="button" className="flex items-center gap-1.5 text-[11px] font-semibold text-[#667781] transition-colors hover:text-[#1e40af]">
                <Filter size={14} />
                {t('common.filter')}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-hide min-h-[200px]">
              {displayedReviews.map((review) => (
                <ReviewItem
                  key={review.id}
                  name={`${review.reviewer_name || `User ${review.reviewer_user_id}`}`}
                  date={new Date(review.created_at).toLocaleDateString("en-US", {
                    month: "short", day: "numeric", year: "numeric",
                  })}
                  rating={review.rating}
                  text={review.review_text}
                  status={review.review_status}
                />
              ))}
              {reviews.length === 0 && (
                <div className="py-10 text-center text-[13px] font-medium text-[#667781]">{t('reviews.noReviewsFound')}</div>
              )}
              {reviews.length > 0 && displayedReviews.length === 0 && (
                <div className="py-10 text-center text-[13px] font-medium text-[#667781]">{t('reviews.noReviewsMatchSearch')}</div>
              )}
            </div>
          </Card>
        </div>
      </PageSection>
    </PageWrapper>
  );
};

export default ReviewsDashboard;
