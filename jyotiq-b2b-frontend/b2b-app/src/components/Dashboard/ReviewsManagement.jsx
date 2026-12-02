import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  getReviews,
  deleteReview,
  updateReviewStatus,
} from "../../services/reviewService";
import {
  Star,
  MessageSquare,
  Trash2,
  EyeOff,
  ChevronDown,
  LineChart,
  Zap,
  RefreshCw,
} from "lucide-react";
import PageWrapper, { ActionBtn } from "../Layout/PageWrapper";
import { Badge, SubPageWrapper } from "../ui";
import { useLanguage } from "../../i18n";

// ── Review Card ───────────────────────────────────────────────────────────────
const ReviewCard = ({
  id,
  name,
  session,
  date,
  rating,
  comment,
  tags,
  type,
  image,
  onApprove,
  onDelete,
}) => (
  <div
    className={`mb-3 rounded-2xl border bg-white p-4 shadow-sm transition-shadow hover:shadow-md ${
      type === "featured" ? "border-[#93c5fd] ring-1 ring-[#dbeafe]" : "border-[#e9edef]"
    }`}
  >
    <div className="mb-3 flex items-start justify-between gap-2">
      <div className="flex min-w-0 items-center gap-3">
        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-[#e9edef] shadow-sm">
          <img src={image} alt={name} className="h-full w-full object-cover" />
        </div>
        <div className="min-w-0">
          <h4 className="truncate text-sm font-semibold leading-tight text-[#111b21]">{name}</h4>
          <p className="mt-0.5 text-[11px] text-[#667781]">
            {session} · {date}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        {[...Array(5)].map((_, i) => (
          <Star
            key={i}
            size={13}
            className={i < rating ? "fill-[#1d4ed8] text-[#1d4ed8]" : "text-[#e9edef]"}
          />
        ))}
      </div>
    </div>

    <p className="mb-3 text-xs italic leading-relaxed text-[#3b4a54]">&ldquo;{comment}&rdquo;</p>

    <div className="flex flex-col gap-3 border-t border-[#f0f2f5] pt-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-1.5">
        {tags.map((tag, i) => (
          <Badge
            key={i}
            variant={tag === "FEATURED" ? "success" : tag === "PENDING" ? "warning" : "neutral"}
            dot
          >
            {tag}
          </Badge>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
        {type === "pending" ? (
          <>
            <button
              type="button"
              onClick={() => onApprove(id)}
              className="rounded-lg bg-[#1d4ed8] px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#1e40af]"
            >
              Approve
            </button>
            <button
              type="button"
              onClick={() => onDelete(id)}
              className="text-[#8696a0] transition-colors hover:text-red-600"
            >
              <Trash2 size={14} />
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onDelete(id)}
              className="text-[#8696a0] transition-colors hover:text-red-600"
            >
              <Trash2 size={13} />
            </button>
          </>
        )}
      </div>
    </div>
  </div>
);

// ── Filter Select ─────────────────────────────────────────────────────────────
const FilterSelect = ({ label, value, onChange, options }) => (
  <div className="space-y-1.5">
    <label className="px-0.5 text-[11px] font-medium text-[#667781]">{label}</label>
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full cursor-pointer appearance-none rounded-xl border border-[#e9edef] bg-[#f0f2f5] px-3 py-2.5 text-xs font-medium text-[#111b21] transition-all hover:bg-[#e9edef]/60 focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/25"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={12}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#8696a0]"
      />
    </div>
  </div>
);

// ── Main Component ────────────────────────────────────────────────────────────
const ReviewsManagement = () => {
  const { t } = useLanguage();
  const [reviews, setReviews] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [averageRating, setAverageRating] = useState("0.0");
  const [ratingDist, setRatingDist] = useState([
    { star: 5, perc: 0 },
    { star: 4, perc: 0 },
    { star: 3, perc: 0 },
  ]);
  const [newReviews, setNewReviews] = useState(0);

  // ── Filter state ────────────────────────────────────────────────────────────
  const [filterRating, setFilterRating] = useState("all");
  const [filterDateRange, setFilterDateRange] = useState("all");
  const [filterSession, setFilterSession] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  // ── Derive unique session titles for filter options ─────────────────────────
  const sessionOptions = useMemo(() => {
    const unique = [...new Set(reviews.map((r) => r.title).filter(Boolean))];
    return [
      { value: "all", label: "All Sessions" },
      ...unique.map((s) => ({ value: s, label: s })),
    ];
  }, [reviews]);

  // ── Filtered reviews ────────────────────────────────────────────────────────
  const filteredReviews = useMemo(() => {
    const now = new Date();
    const byFilters = reviews.filter((review) => {
      if (
        filterRating !== "all" &&
        Math.round(review.rating) !== parseInt(filterRating)
      )
        return false;

      if (filterDateRange !== "all") {
        const created = new Date(review.created_at);
        const diffDays = (now - created) / (1000 * 60 * 60 * 24);
        if (filterDateRange === "7" && diffDays > 7) return false;
        if (filterDateRange === "30" && diffDays > 30) return false;
        if (filterDateRange === "90" && diffDays > 90) return false;
      }

      if (filterSession !== "all" && review.title !== filterSession)
        return false;

      return true;
    });

    const q = searchQuery.trim().toLowerCase();
    if (!q) return byFilters;
    return byFilters.filter((review) => {
      const name = (review.reviewer_name || "").toLowerCase();
      const text = (review.review_text || "").toLowerCase();
      const title = (review.title || "").toLowerCase();
      const status = (review.review_status || "").toLowerCase();
      return name.includes(q) || text.includes(q) || title.includes(q) || status.includes(q);
    });
  }, [reviews, filterRating, filterDateRange, filterSession, searchQuery]);

  const handleClearFilters = () => {
    setFilterRating("all");
    setFilterDateRange("all");
    setFilterSession("all");
    setSearchQuery("");
  };

  const isFiltered =
    filterRating !== "all" ||
    filterDateRange !== "all" ||
    filterSession !== "all" ||
    searchQuery.trim() !== "";

  // ── Data fetching ───────────────────────────────────────────────────────────
  const fetchReviewsData = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await getReviews(1);
      if (response && response.responseCode === "00") {
        const data = response.data || [];
        setReviews(
          [...data].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
        );

        if (data.length > 0) {
          const sum = data.reduce((acc, curr) => acc + curr.rating, 0);
          setAverageRating((sum / data.length).toFixed(1));
          setRatingDist(
            [5, 4, 3].map((star) => {
              const count = data.filter(
                (r) => Math.round(r.rating) === star,
              ).length;
              return { star, perc: Math.round((count / data.length) * 100) };
            }),
          );
        } else {
          setAverageRating("0.0");
          setRatingDist([
            { star: 5, perc: 0 },
            { star: 4, perc: 0 },
            { star: 3, perc: 0 },
          ]);
        }
        setNewReviews(data.filter((r) => r.review_status === "PENDING").length);
      }
    } catch (error) {
      console.error("Failed to fetch reviews:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReviewsData();
  }, [fetchReviewsData]);

  const handleApprove = async (id) => {
    try {
      const response = await updateReviewStatus(id, "APPROVED");
      if (response && response.responseCode === "00") fetchReviewsData();
      else alert(response?.responseMessage || "Failed to approve");
    } catch (error) {
      console.error("Failed to approve review:", error);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this review?")) return;
    try {
      const response = await deleteReview(id);
      if (response && response.responseCode === "00")
        setReviews(reviews.filter((r) => r.id !== id));
      else alert(response?.responseMessage || "Failed to delete");
    } catch (error) {
      console.error("Failed to delete review:", error);
    }
  };

  return (
    <PageWrapper
      title={t('reviews.managementTitle')}
      subtitle={
        reviews.length
          ? `${reviews.length} ${t('reviews.totalDotAvg')} ${averageRating} / 5`
          : t('reviews.managementSubtitle')
      }
      icon={MessageSquare}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder={t('reviews.searchPlaceholder')}
      headerRight={
        <ActionBtn onClick={fetchReviewsData} title="Refresh">
          <RefreshCw size={16} />
        </ActionBtn>
      }
      contentClass="min-h-0"
    >
      <SubPageWrapper innerClassName="space-y-3">
          <div className="rounded-2xl border border-[#e9edef] bg-white p-4 shadow-sm md:p-5">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <FilterSelect
                label="Rating"
                value={filterRating}
                onChange={setFilterRating}
                options={[
                  { value: "all", label: "All Ratings" },
                  { value: "5", label: "⭐⭐⭐⭐⭐ 5 Stars" },
                  { value: "4", label: "⭐⭐⭐⭐ 4 Stars" },
                  { value: "3", label: "⭐⭐⭐ 3 Stars" },
                  { value: "2", label: "⭐⭐ 2 Stars" },
                  { value: "1", label: "⭐ 1 Star" },
                ]}
              />

              <FilterSelect
                label="Date range"
                value={filterDateRange}
                onChange={setFilterDateRange}
                options={[
                  { value: "all", label: "All Time" },
                  { value: "7", label: "Last 7 Days" },
                  { value: "30", label: "Last 30 Days" },
                  { value: "90", label: "Last 90 Days" },
                ]}
              />

              <FilterSelect
                label="Session type"
                value={filterSession}
                onChange={setFilterSession}
                options={sessionOptions}
              />

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className={`w-full rounded-xl py-2.5 text-xs font-semibold transition-all ${
                    isFiltered
                      ? "bg-[#dbeafe] text-[#1e40af] ring-1 ring-[#93c5fd] hover:bg-[#dbeafe]"
                      : "cursor-default bg-[#f0f2f5] text-[#8696a0]"
                  }`}
                  disabled={!isFiltered}
                >
                  {isFiltered ? "Clear filters & search" : "No filters active"}
                </button>
              </div>
            </div>

            {isFiltered && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-medium text-[#667781]">Showing</span>
                <span className="rounded-full bg-[#1d4ed8] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                  {filteredReviews.length} of {reviews.length}
                </span>
                <span className="text-[11px] font-medium text-[#667781]">reviews match</span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
            <div className="min-w-0 flex-1">
              {isLoading ? (
                <div className="rounded-2xl border border-[#e9edef] bg-white py-14 text-center text-sm font-medium text-[#667781]">
                  Loading reviews…
                </div>
              ) : filteredReviews.length > 0 ? (
                filteredReviews.map((review) => (
                  <ReviewCard
                    key={review.id}
                    id={review.id}
                    name={review.reviewer_name || "User"}
                    session={review.title || "Session"}
                    date={new Date(review.created_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                    rating={review.rating}
                    image={`https://ui-avatars.com/api/?name=${encodeURIComponent(review.reviewer_name || "User")}&background=random`}
                    comment={review.review_text}
                    tags={[review.review_status]}
                    type={review.review_status === "PENDING" ? "pending" : "public"}
                    onApprove={handleApprove}
                    onDelete={handleDelete}
                  />
                ))
              ) : (
                <div className="rounded-2xl border-2 border-dashed border-[#d1d7db] bg-white py-14 text-center text-sm font-medium text-[#667781]">
                  {isFiltered
                    ? "No reviews match your filters or search."
                    : "No reviews found."}
                </div>
              )}
            </div>

            <div className="w-full shrink-0 space-y-3 xl:w-[280px]">
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1e40af] to-[#1e3a8a] p-5 text-white shadow-md ring-1 ring-[#93c5fd]/40">
                <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/10 blur-2xl" />
                <div className="relative mb-4 flex items-start justify-between">
                  <div>
                    <p className="mb-1 text-[10px] font-semibold tracking-tight text-white/80">
                      Average rating
                    </p>
                    <p className="text-4xl font-semibold tabular-nums tracking-tight text-white/100">
                      {averageRating}
                    </p>
                  </div>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm">
                    <LineChart size={18} className="text-white" />
                  </div>
                </div>

                <div className="relative mb-4 space-y-2.5">
                  {ratingDist.map((item) => (
                    <div key={item.star} className="flex items-center gap-2.5">
                      <span className="w-2 text-[10px] font-semibold tabular-nums text-white">{item.star}</span>
                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/20">
                        <div
                          className="h-full rounded-full bg-white"
                          style={{ width: `${item.perc}%` }}
                        />
                      </div>
                      <span className="w-8 text-right text-[10px] font-semibold tabular-nums text-white">{item.perc}%</span>
                    </div>
                  ))}
                </div>

                <p className="relative text-[11px] font-medium leading-relaxed text-white/95">
                  Based on <span className="font-semibold text-white">{reviews.length}</span> total reviews.
                </p>
              </div>

              <div className="space-y-4 rounded-2xl border border-[#e9edef] bg-white p-4 shadow-sm">
                <div className="flex items-center gap-2">
                  <Zap size={15} className="text-[#1d4ed8]" />
                  <h3 className="text-xs font-semibold text-[#111b21]">Review performance</h3>
                </div>

                {[
                  {
                    label: "New reviews",
                    value: newReviews,
                    badge:
                      newReviews > 0
                        ? {
                            text: `+${newReviews} pending`,
                            cls: "bg-[#dbeafe] text-[#1e40af] ring-1 ring-[#93c5fd] animate-pulse",
                          }
                        : null,
                  },
                  {
                    label: "Avg response time",
                    value: "2.4h",
                    badge: { text: "-12min", cls: "bg-[#fdecea] text-[#e53935] ring-1 ring-[#f9dddb]" },
                  },
                  {
                    label: "Review conversion",
                    value: "18.5%",
                    badge: { text: "+1.2%", cls: "bg-[#dbeafe] text-[#1e40af] ring-1 ring-[#93c5fd]" },
                  },
                ].map(({ label, value, badge }, i) => (
                  <div
                    key={i}
                    className={`flex items-center justify-between ${i > 0 ? "border-t border-[#f0f2f5] pt-3" : ""}`}
                  >
                    <div>
                      <p className="mb-0.5 text-[10px] font-medium text-[#667781]">{label}</p>
                      <h4 className="text-lg font-semibold tabular-nums tracking-tight text-[#111b21]">{value}</h4>
                    </div>
                    {badge && (
                      <span className={`rounded-lg px-2 py-0.5 text-[9px] font-semibold ${badge.cls}`}>
                        {badge.text}
                      </span>
                    )}
                  </div>
                ))}
              </div>

            </div>
          </div>
      </SubPageWrapper>
    </PageWrapper>
  );
};

export default ReviewsManagement;
