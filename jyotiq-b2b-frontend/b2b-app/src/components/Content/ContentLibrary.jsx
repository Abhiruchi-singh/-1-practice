import React, { useState, useEffect } from 'react';
import {
  ChevronDown,
  Grid3X3,
  List,
  Search,
  SlidersHorizontal,
  Plus,
  Clock,
  Bookmark,
  BookmarkCheck,
  ArrowUpRight,
  Loader2,
  Star,
  Layers,
  Sparkles,
  Tag,
  LayoutGrid,
  Library,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import contentService from '../../services/contentService';
import { useNavigate } from 'react-router-dom';
import PageWrapper from '../Layout/PageWrapper';
import { SubPageWrapper } from '../ui';
import { useLanguage } from '../../i18n';

// ── Helpers ───────────────────────────────────────────────────────────────────
const categoryColors = {
  ASTROLOGY: 'bg-violet-50 text-violet-600',
  HEALING: 'bg-[#dbeafe] text-[#1e40af]',
  KARMA: 'bg-amber-50 text-amber-600',
  'PLR ORIGINAL': 'bg-[#dbeafe] text-[#1e40af]',
  GENERAL: 'bg-slate-100 text-slate-500',
};
const getCategoryStyle = (cat = '') =>
  categoryColors[cat.toUpperCase()] || 'bg-slate-100 text-slate-500';

const FALLBACK_POSTS = [
  {
    id: 1,
    title: 'Understanding Your Past Life Patterns',
    category: 'KARMA · HEALING',
    description: 'Dive deep into the karmic loops shaping your present. Five actionable steps to identify and heal patterns that hold you back.',
    image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=800&auto=format&fit=crop',
    readTime: 8,
    isNew: true,
  },
  {
    id: 2,
    title: 'The 12 Houses: A Modern Business Interpretation',
    category: 'PLR ORIGINAL',
    description: 'Re-contextualising ancient house meanings for 21st-century entrepreneurs.',
    image: 'https://images.unsplash.com/photo-1518133910546-b6c2fb7d79e3?q=80&w=600&auto=format&fit=crop',
    readTime: 6,
    isNew: false,
  },
  {
    id: 3,
    title: 'Lunar Cycle Detox Rituals',
    category: 'HEALING',
    description: 'A month-long content series mapping detoxification practices to the phases of the moon.',
    image: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?q=80&w=600&auto=format&fit=crop',
    readTime: 5,
    isNew: false,
  },
  {
    id: 4,
    title: 'Saturn Returns: A Professional Pivot Point',
    category: 'KARMA',
    description: "Expert analysis of Saturn's influence on career milestones and long-term professional strategy.",
    image: 'https://images.unsplash.com/photo-1444703686981-a3abbc4d4fe3?q=80&w=600&auto=format&fit=crop',
    readTime: 7,
    isNew: false,
  },
  {
    id: 5,
    title: 'Venus Retrograde Relationship Guide',
    category: 'ASTROLOGY',
    description: 'Navigate Venus retrograde with clarity. A practical guide for advisors helping clients through relationship turbulence.',
    image: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=600&auto=format&fit=crop',
    readTime: 4,
    isNew: false,
  },
  {
    id: 6,
    title: 'Mercury Retrograde Survival Kit',
    category: 'ASTROLOGY',
    description: 'Everything your clients need to know about communication, contracts, and tech during Mercury retrograde.',
    image: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?q=80&w=600&auto=format&fit=crop',
    readTime: 5,
    isNew: false,
  },
];

// ── Hero / Featured Card ───────────────────────────────────────────────────────
const HeroCard = ({ post, onBookmark, bookmarked }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    className="relative bg-white rounded-2xl border border-slate-100 overflow-hidden flex flex-col lg:flex-row shadow-sm group col-span-full"
    style={{ minHeight: 220 }}
  >
    {/* Image */}
    <div className="relative lg:w-[38%] h-44 lg:h-auto overflow-hidden shrink-0">
      <img
        src={post.image}
        alt={post.title}
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-transparent to-white/10" />
      {post.isNew && (
        <span className="absolute top-3 left-3 flex items-center gap-1 bg-[#1d4ed8] text-white text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full shadow-lg shadow-sm">
          <Sparkles size={8} /> New
        </span>
      )}
    </div>

    {/* Content */}
    <div className="flex flex-col justify-between p-5 flex-1">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${getCategoryStyle(post.category)}`}>
            {post.category}
          </span>
          <button
            onClick={() => onBookmark(post.id)}
            className="p-1.5 rounded-lg hover:bg-slate-50 transition-colors text-slate-300 hover:text-[#1d4ed8]"
          >
            {bookmarked ? <BookmarkCheck size={14} className="text-[#1d4ed8]" /> : <Bookmark size={14} />}
          </button>
        </div>
        <h2 className="text-base font-bold text-slate-900 leading-snug tracking-tight">{post.title}</h2>
        <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2">{post.description}</p>
      </div>
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-50">
        <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
          <Clock size={10} /> {post.readTime} min read
        </span>
        <button className="flex items-center gap-1 text-[10px] font-bold text-[#1e40af] hover:text-[#1e40af] transition-colors">
          View Post <ArrowUpRight size={11} />
        </button>
      </div>
    </div>
  </motion.div>
);

// ── Grid Card ─────────────────────────────────────────────────────────────────
const GridCard = ({ post, onBookmark, bookmarked, index }) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: index * 0.05 }}
    whileHover={{ y: -3 }}
    className="bg-white rounded-2xl border border-slate-100 overflow-hidden flex flex-col shadow-sm hover:shadow-md transition-all group cursor-pointer"
  >
    {/* Image */}
    <div className="relative h-36 overflow-hidden shrink-0">
      <img
        src={post.image}
        alt={post.title}
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      {post.isNew && (
        <span className="absolute top-2.5 left-2.5 flex items-center gap-1 bg-[#1d4ed8] text-white text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full shadow-md">
          <Sparkles size={7} /> New
        </span>
      )}
      <button
        onClick={(e) => { e.stopPropagation(); onBookmark(post.id); }}
        className="absolute top-2.5 right-2.5 p-1.5 bg-white/90 backdrop-blur-sm rounded-lg shadow-sm hover:bg-white transition-all opacity-0 group-hover:opacity-100"
      >
        {bookmarked ? <BookmarkCheck size={12} className="text-[#1d4ed8]" /> : <Bookmark size={12} className="text-slate-400" />}
      </button>
    </div>

    {/* Content */}
    <div className="p-4 flex flex-col flex-1">
      <span className={`self-start text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full mb-2 ${getCategoryStyle(post.category)}`}>
        {post.category}
      </span>
      <h3 className="text-[13px] font-bold text-slate-900 leading-snug tracking-tight mb-1.5 line-clamp-2">
        {post.title}
      </h3>
      <p className="text-[11px] text-slate-400 leading-relaxed line-clamp-2 flex-1">
        {post.description}
      </p>
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-50">
        <span className="flex items-center gap-1 text-[10px] font-medium text-slate-400">
          <Clock size={9} /> {post.readTime} min
        </span>
        <span className="text-[10px] font-bold text-[#1d4ed8] flex items-center gap-0.5 hover:text-[#1e40af] transition-colors">
          Read <ArrowUpRight size={10} />
        </span>
      </div>
    </div>
  </motion.div>
);

// ── List Card ─────────────────────────────────────────────────────────────────
const ListCard = ({ post, onBookmark, bookmarked, index }) => (
  <motion.div
    initial={{ opacity: 0, x: -8 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay: index * 0.04 }}
    className="bg-white rounded-xl border border-slate-100 overflow-hidden flex items-center gap-4 p-3 shadow-sm hover:shadow-md hover:border-slate-200 transition-all group cursor-pointer"
  >
    <div className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0">
      <img src={post.image} alt={post.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" />
    </div>
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-2 mb-1">
        <span className={`text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-full ${getCategoryStyle(post.category)}`}>
          {post.category}
        </span>
        {post.isNew && (
          <span className="text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-full bg-[#dbeafe] text-[#1e40af]">New</span>
        )}
      </div>
      <h3 className="text-[12px] font-bold text-slate-900 leading-tight truncate">{post.title}</h3>
      <p className="text-[10px] text-slate-400 truncate mt-0.5">{post.description}</p>
    </div>
    <div className="flex items-center gap-3 shrink-0">
      <span className="text-[9px] font-medium text-slate-400 flex items-center gap-1">
        <Clock size={9} />{post.readTime}m
      </span>
      <button onClick={() => onBookmark(post.id)} className="p-1.5 rounded-lg hover:bg-slate-50 transition-colors">
        {bookmarked ? <BookmarkCheck size={13} className="text-[#1d4ed8]" /> : <Bookmark size={13} className="text-slate-300 hover:text-slate-500" />}
      </button>
      <ArrowUpRight size={13} className="text-slate-300 group-hover:text-[#1d4ed8] transition-colors" />
    </div>
  </motion.div>
);

// ── Skeleton Card ─────────────────────────────────────────────────────────────
const SkeletonCard = () => (
  <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden animate-pulse">
    <div className="h-36 bg-slate-100" />
    <div className="p-4 space-y-2">
      <div className="h-2 w-16 bg-slate-100 rounded-full" />
      <div className="h-3 w-3/4 bg-slate-100 rounded-full" />
      <div className="h-2 w-full bg-slate-100 rounded-full" />
      <div className="h-2 w-2/3 bg-slate-100 rounded-full" />
    </div>
  </div>
);

// ── Empty State ───────────────────────────────────────────────────────────────
const EmptyState = () => (
  <div className="col-span-full py-16 flex flex-col items-center gap-3 text-center">
    <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-300">
      <Layers size={22} />
    </div>
    <p className="text-sm font-bold text-slate-500">No content found</p>
    <p className="text-xs text-slate-400">Try adjusting your filters or create new content</p>
  </div>
);

// ── Main Component ────────────────────────────────────────────────────────────
const CATEGORIES = ['All', 'Astrology', 'Healing', 'Karma', 'PLR Original', 'General'];

const ContentLibrary = () => {
  const { t } = useLanguage();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [bookmarks, setBookmarks] = useState(new Set());
  const [showBookmarked, setShowBookmarked] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        setLoading(true);
        const res = await contentService.getPosts();
        let postsArray = [];
        if (Array.isArray(res)) postsArray = Array.isArray(res[0]) ? res[0] : res;
        else if (res.data && Array.isArray(res.data)) postsArray = Array.isArray(res.data[0]) ? res.data[0] : res.data;
        setPosts(postsArray);
      } catch (err) {
        setError('Failed to load content');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchPosts();
  }, []);

  const toggleBookmark = (id) => {
    setBookmarks((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const displayPosts = (
    posts.length > 0
      ? posts.map((p, idx) => ({
          id: p.id,
          title: p.title,
          category: (p.category?.title || p.category_name || 'General'),
          description: p.excerpt || '',
          image: p.featured_image_url || p.featuredImageUrl || FALLBACK_POSTS[idx % FALLBACK_POSTS.length]?.image,
          readTime: Math.max(1, Math.round((p.excerpt?.split(' ').length || 100) / 200)),
          isNew: idx === 0,
        }))
      : FALLBACK_POSTS
  );

  const filtered = displayPosts.filter((p) => {
    const matchCat = activeCategory === 'All' || p.category.toLowerCase().includes(activeCategory.toLowerCase());
    const matchSearch = !searchQuery || p.title.toLowerCase().includes(searchQuery.toLowerCase()) || p.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchBookmark = !showBookmarked || bookmarks.has(p.id);
    return matchCat && matchSearch && matchBookmark;
  });

  const [heroPost, ...restPosts] = filtered;

  return (
    <PageWrapper
      title={t('content.libraryTitle')}
      subtitle={`${displayPosts.length} ${t('content.articles')} · ${t('content.browseOpenPosts')}`}
      icon={Library}
      contentClass="min-h-0"
      headerRight={
        <button
          type="button"
          onClick={() => navigate('/dashboard/content-editor')}
          className="flex h-9 items-center gap-1.5 rounded-full bg-[#1d4ed8] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#1e40af]"
        >
          <Plus size={14} strokeWidth={2.5} /> New post
        </button>
      }
    >
      <SubPageWrapper innerClassName="space-y-5">

        {/* ── Controls Bar ── */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          {/* Search */}
          <div className="relative flex-1 max-w-xs">
            <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder={t('content.searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 ring-blue-500/20 focus:border-[#93c5fd] transition-all"
            />
          </div>

          {/* Category pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 flex-nowrap">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`whitespace-nowrap text-[10px] font-bold px-3 py-1.5 rounded-xl transition-all ${
                  activeCategory === cat
                    ? 'bg-[#1d4ed8] text-white shadow-sm shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-500 hover:border-[#93c5fd] hover:text-[#1e40af]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-1.5 ml-auto shrink-0">
            <button
              onClick={() => setShowBookmarked(!showBookmarked)}
              className={`p-2 rounded-xl border transition-all ${showBookmarked ? 'bg-blue-50 border-[#93c5fd] text-[#1e40af]' : 'bg-white border-slate-200 text-slate-400 hover:text-slate-600'}`}
              title="Show bookmarked"
            >
              <Bookmark size={13} />
            </button>
            <div className="flex items-center bg-white border border-slate-200 rounded-xl overflow-hidden">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 transition-all ${viewMode === 'grid' ? 'bg-[#dbeafe] text-[#1e40af]' : 'text-slate-400 hover:text-slate-600'}`}
              >
                <LayoutGrid size={13} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 transition-all ${viewMode === 'list' ? 'bg-[#dbeafe] text-[#1e40af]' : 'text-slate-400 hover:text-slate-600'}`}
              >
                <List size={13} />
              </button>
            </div>
          </div>
        </div>

        {/* ── Error ── */}
        {error && (
          <div className="bg-red-50 border border-red-100 text-red-600 px-4 py-3 rounded-xl text-xs font-semibold">
            {error}
          </div>
        )}

        {/* ── Stats Bar ── */}
        {!loading && (
          <div className="flex items-center gap-4">
            <span className="text-[11px] font-medium text-[#667781]">
              {filtered.length} result{filtered.length !== 1 ? 's' : ''}
            </span>
            {bookmarks.size > 0 && (
              <span className="flex items-center gap-1 text-[10px] font-bold text-[#1d4ed8]">
                <BookmarkCheck size={10} /> {bookmarks.size} saved
              </span>
            )}
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="text-[10px] font-bold text-slate-400 hover:text-red-500 flex items-center gap-1 transition-colors"
              >
                Clear search ×
              </button>
            )}
          </div>
        )}

        {/* ── Content Area ── */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="grid grid-cols-1"><EmptyState /></div>
        ) : viewMode === 'grid' ? (
          <div className="space-y-4">
            {/* Hero — first post */}
            {heroPost && (
              <HeroCard
                post={heroPost}
                onBookmark={toggleBookmark}
                bookmarked={bookmarks.has(heroPost.id)}
              />
            )}
            {/* Grid — rest */}
            {restPosts.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {restPosts.map((post, i) => (
                  <GridCard
                    key={post.id || i}
                    post={post}
                    onBookmark={toggleBookmark}
                    bookmarked={bookmarks.has(post.id)}
                    index={i}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          // List view
          <div className="space-y-2">
            {filtered.map((post, i) => (
              <ListCard
                key={post.id || i}
                post={post}
                onBookmark={toggleBookmark}
                bookmarked={bookmarks.has(post.id)}
                index={i}
              />
            ))}
          </div>
        )}

        {/* ── Load More ── */}
        {!loading && filtered.length > 0 && (
          <div className="flex justify-center pt-2">
            <button className="flex items-center gap-2 px-6 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-all">
              Load more <ChevronDown size={13} />
            </button>
          </div>
        )}
      </SubPageWrapper>
    </PageWrapper>
  );
};

export default ContentLibrary;