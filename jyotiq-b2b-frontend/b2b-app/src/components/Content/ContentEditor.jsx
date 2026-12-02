import React, { useState, useEffect, useRef } from 'react';
import {
  Bold, Italic, Underline, List, ListOrdered, Quote,
  Link2, Image as ImageIcon, Code, ChevronDown, X,
  Clock, Lightbulb, ExternalLink, Loader2, Tag as TagIcon,
  Upload, CheckCircle2, AlertCircle, RefreshCw, ArrowLeft, PenLine,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import contentService from '../../services/contentService';
import { useNavigate, useSearchParams } from 'react-router-dom';
import PageWrapper, { ActionBtn } from '../Layout/PageWrapper';
import { SubPageWrapper } from '../ui';
import { useLanguage } from '../../i18n';
import { getContentImageUploadUrl } from '../../config/apiEndpoints.js';

// ── Image Upload ──────────────────────────────────────────────────────────────
const uploadImage = async (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch(getContentImageUploadUrl(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: reader.result }),
        });
        const data = await res.json();
        if (data.status && data.url) resolve(data.url);
        else reject(new Error(data.message || 'Upload failed'));
      } catch (err) { reject(err); }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
};

// ── Toast ─────────────────────────────────────────────────────────────────────
const Toast = ({ message, type, onClose }) => (
  <AnimatePresence>
    {message && (
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.95 }}
        className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl text-sm font-bold ${
          type === 'success' ? 'bg-emerald-600 text-white shadow-emerald-200'
          : type === 'error' ? 'bg-red-500 text-white shadow-red-200'
          : 'bg-[#1d4ed8] text-white shadow-sm'
        }`}
      >
        {type === 'success' ? <CheckCircle2 size={16} />
          : type === 'error' ? <AlertCircle size={16} />
          : <Loader2 size={16} className="animate-spin" />}
        {message}
        <button onClick={onClose} className="ml-2 opacity-70 hover:opacity-100">
          <X size={14} />
        </button>
      </motion.div>
    )}
  </AnimatePresence>
);

// ── Featured Image Card ───────────────────────────────────────────────────────
const FeaturedImageCard = ({ featuredImage, setFeaturedImage }) => {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = async (file) => {
    if (!file) return;
    if (!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)) {
      setUploadError('Only JPG, PNG, WEBP, GIF allowed'); return;
    }
    if (file.size > 5 * 1024 * 1024) { setUploadError('Max 5MB'); return; }
    setUploadError(null); setUploading(true);
    try { setFeaturedImage(await uploadImage(file)); }
    catch (err) { setUploadError(err.message || 'Upload failed'); }
    finally { setUploading(false); }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
      <h4 className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Featured Image</h4>
      {featuredImage && (
        <div className="relative aspect-video rounded-2xl overflow-hidden border border-slate-100 group">
          <img src={featuredImage} alt="Featured" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center gap-3">
            <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-1.5 px-3 py-2 bg-white rounded-xl text-xs font-bold text-slate-800 hover:bg-slate-50">
              <RefreshCw size={12} /> Replace
            </button>
            <button onClick={() => setFeaturedImage('')} className="flex items-center gap-1.5 px-3 py-2 bg-red-500 rounded-xl text-xs font-bold text-white hover:bg-red-600">
              <X size={12} /> Remove
            </button>
          </div>
        </div>
      )}
      {!featuredImage && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files?.[0]); }}
          onClick={() => fileInputRef.current?.click()}
          className={`relative aspect-video rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all ${
            dragOver ? 'border-blue-400 bg-blue-50' : 'border-slate-200 bg-slate-50 hover:border-[#93c5fd] hover:bg-blue-50/40'
          }`}
        >
          {uploading ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 size={24} className="animate-spin text-[#1d4ed8]" />
              <p className="text-xs font-bold text-[#1d4ed8]">Uploading...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 text-center px-4">
              <div className="w-10 h-10 rounded-2xl bg-blue-100 text-[#1d4ed8] flex items-center justify-center">
                <Upload size={18} />
              </div>
              <p className="text-xs font-bold text-slate-600">Drag & drop or <span className="text-[#1e40af]">click to upload</span></p>
              <p className="text-[10px] text-slate-400">JPG, PNG, WEBP · Max 5MB</p>
            </div>
          )}
        </div>
      )}
      <div className="relative">
        <ImageIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs focus:ring-2 ring-blue-500/20 outline-none"
          value={featuredImage}
          onChange={(e) => setFeaturedImage(e.target.value)}
          placeholder="Or paste image URL..."
        />
      </div>
      {uploadError && (
        <div className="flex items-center gap-2 text-[11px] font-semibold text-red-500 bg-red-50 px-3 py-2 rounded-xl">
          <AlertCircle size={12} /> {uploadError}
        </div>
      )}
      {featuredImage && (
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 hover:border-[#93c5fd] hover:text-[#1e40af] transition-all disabled:opacity-50"
        >
          {uploading ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
          {uploading ? 'Uploading...' : 'Upload New Image'}
        </button>
      )}
      <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden"
        onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ''; }} />
    </div>
  );
};

// ── Helpers ───────────────────────────────────────────────────────────────────
const getReadingTime = (text) => {
  const wordCount = text?.replace(/<[^>]*>/g, '').split(/\s+/).filter(Boolean).length || 0;
  return { mins: Math.max(1, Math.round(wordCount / 200)), wordCount };
};

const toSlug = (text) =>
  text.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '');

// ── Main Component ────────────────────────────────────────────────────────────
const ContentEditor = () => {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // ── Edit mode detection ──
  const slugParam = searchParams.get('slug'); // ?slug=healing-past-life-trauma
  const isEditMode = !!slugParam;

  // ── Form state ──
  const [postId,            setPostId]            = useState(null);
  const [title,             setTitle]             = useState('');
  const [content,           setContent]           = useState('');
  const [excerpt,           setExcerpt]           = useState('');
  const [featuredImage,     setFeaturedImage]     = useState('');
  const [categories,        setCategories]        = useState([]);
  const [selectedCategoryId,setSelectedCategoryId]= useState('');
  const [tags,              setTags]              = useState([]);
  const [currentSlug,       setCurrentSlug]       = useState('');
  const [postStatus,        setPostStatus]        = useState('DRAFT');

  // ── UI state ──
  const [loading,     setLoading]     = useState(false);
  const [fetchingPost,setFetchingPost]= useState(false);
  const [toast,       setToast]       = useState({ message: '', type: '' });

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: '' }), 4000);
  };

  // ── Fetch categories ──
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await contentService.getCategories();
        const cats = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
        setCategories(cats);
        if (cats.length > 0 && !selectedCategoryId) setSelectedCategoryId(String(cats[0].id));
      } catch { /* non-critical */ }
    };
    fetchCategories();
  }, []);

  // ── Fetch post by slug (edit mode only) ──
  useEffect(() => {
    if (!isEditMode) return;

    const fetchPost = async () => {
      setFetchingPost(true);
      try {
        const res = await contentService.getPostBySlug(slugParam);
        // Support both { data: {...} } and the object directly
        const post = res?.data ?? res;

        if (!post?.id) throw new Error('Post not found');

        setPostId(post.id);
        setTitle(post.title ?? '');
        setContent(post.content_html ?? '');
        setExcerpt(post.excerpt ?? '');
        setFeaturedImage(post.featured_image_url ?? '');
        setCurrentSlug(post.slug ?? '');
        setPostStatus(post.status ?? 'DRAFT');

        // Tags — stored as comma-separated string
        if (post.tags) {
          setTags(typeof post.tags === 'string'
            ? post.tags.split(',').map(t => t.trim()).filter(Boolean)
            : post.tags);
        }

        // Category
        if (post.category_id) setSelectedCategoryId(String(post.category_id));

      } catch (err) {
        showToast('Failed to load post: ' + (err.message || 'Unknown error'), 'error');
      } finally {
        setFetchingPost(false);
      }
    };

    fetchPost();
  }, [slugParam]);

  // ── Save / Publish ──
  const handleSave = async (publish = false) => {
    if (!title.trim()) { showToast('Please enter a title', 'error'); return; }

    setLoading(true);
    showToast(publish ? 'Publishing...' : 'Saving draft...', 'info');

    const payload = {
      tenantId: 1,
      categoryId: selectedCategoryId ? Number(selectedCategoryId) : null,
      title,
      slug: currentSlug || toSlug(title),
      excerpt,
      contentHtml: content,
      featuredImageUrl: featuredImage,
      seoTitle: title,
      seoDescription: excerpt,
      status: publish ? 'PUBLISHED' : 'DRAFT',
      scheduledAt: null,
      tags: tags.join(','),
    };

    try {
      if (isEditMode && postId) {
        // ── UPDATE existing post ──
        const res = await contentService.updatePost(postId, payload);
        const ok = res?.responseCode === '00' || res?.status === 0 || res?.id;
        if (ok) {
          showToast(
            publish ? 'Post updated & published!' : 'Post updated successfully!',
            'success'
          );
          setTimeout(() => navigate('/dashboard/content-dashboard'), 1200);
        } else {
          showToast('Update failed: ' + (res?.responseMessage || res?.message || 'Unknown error'), 'error');
        }
      } else {
        // ── CREATE new post ──
        const res = await contentService.createPost(payload);
        const newId = res?.id ?? res?.data?.id;
        const ok = newId || res?.responseCode === '00' || res?.status === 0;
        if (ok) {
          if (publish && newId) {
            await contentService.publishPost(newId);
          }
          showToast(publish ? 'Content published!' : 'Draft saved!', 'success');
          setTimeout(() => navigate('/dashboard/content-dashboard'), 1200);
        } else {
          showToast('Failed: ' + (res?.message || 'Unknown error'), 'error');
        }
      }
    } catch (err) {
      showToast('An error occurred: ' + (err.message || ''), 'error');
    } finally {
      setLoading(false);
    }
  };

  const removeTag = (t) => setTags(tags.filter(tag => tag !== t));
  const addTag = (e) => {
    if (e.key === 'Enter' && e.target.value.trim()) {
      const tag = e.target.value.trim();
      if (!tags.includes(tag)) setTags([...tags, tag]);
      e.target.value = '';
    }
  };

  const { mins, wordCount } = getReadingTime(content);

  // ── Full-page loader while fetching post ──
  if (fetchingPost) {
    return (
      <PageWrapper
        title={t('content.editorTitle')}
        subtitle={t('content.loadingPost')}
        icon={PenLine}
        contentClass="min-h-0"
      >
        <SubPageWrapper noPad maxWidth="none" innerClassName="flex min-h-[200px] flex-1 flex-col items-center justify-center gap-3">
          <Loader2 size={24} className="animate-spin text-[#1e40af]" />
          <span className="text-[13px] font-medium text-[#667781]">{t('content.loadingPost')}</span>
        </SubPageWrapper>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      title={isEditMode ? t('common.edit') : t('content.editorTitle')}
      subtitle={
        isEditMode
          ? `Draft · ${currentSlug || slugParam || ''}`
          : t('content.editorSubtitle')
      }
      icon={PenLine}
      contentClass="min-h-0"
      headerRight={
        <>
          <ActionBtn onClick={() => navigate('/dashboard/content-dashboard')} title="Back to content home">
            <ArrowLeft size={16} />
          </ActionBtn>
          {isEditMode && postStatus && (
            <span
              className={`hidden rounded-full px-2 py-0.5 text-[10px] font-semibold sm:inline ${
                postStatus === 'PUBLISHED' ? 'bg-[#dbeafe] text-[#1e40af]' : 'bg-[#f0f2f5] text-[#667781]'
              }`}
            >
              {postStatus}
            </span>
          )}
          {loading && <Loader2 className="animate-spin text-[#1e40af]" size={18} />}
          <span className="hidden text-[11px] font-medium text-[#667781] md:inline">English</span>
        </>
      }
    >
      <SubPageWrapper innerClassName="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">

        {/* ── Main Editor ── */}
        <div className="lg:col-span-2 space-y-6">

          {/* Title & Tags */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-5">
            <input
              type="text"
              placeholder="Enter title here..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full text-2xl font-bold text-slate-900 border-none focus:ring-0 p-0 placeholder:text-slate-200 outline-none"
            />
            <div className="flex flex-wrap gap-3 items-center">
              {/* Category */}
              <div className="relative">
                <select
                  className="appearance-none px-3 py-1.5 bg-blue-50 rounded-full text-xs font-bold text-blue-700 border border-blue-100 focus:ring-2 ring-blue-500/20 outline-none pr-8"
                  value={selectedCategoryId}
                  onChange={(e) => setSelectedCategoryId(e.target.value)}
                >
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.title}</option>
                  ))}
                  {categories.length === 0 && <option value="1">Astrology Guides</option>}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-blue-400" />
              </div>

              {/* Tags */}
              {tags.map(tag => (
                <div key={tag} className="flex items-center gap-2 px-3 py-2 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold uppercase tracking-wider group">
                  {tag}
                  <button onClick={() => removeTag(tag)} className="hover:text-red-500 transition-colors">
                    <X size={12} className="group-hover:scale-125 transition-transform" />
                  </button>
                </div>
              ))}
              <div className="relative">
                <TagIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Add tag..."
                  onKeyDown={addTag}
                  className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-100 rounded-full text-xs font-medium focus:ring-1 ring-blue-500/20 outline-none w-32"
                />
              </div>
            </div>
          </div>

          {/* Rich Editor */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden min-h-[400px] flex flex-col">
            {/* Toolbar */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-1 flex-wrap">
              {[Bold, Italic, Underline, null, List, ListOrdered, Quote, null, Link2, ImageIcon, Code].map((Icon, idx) =>
                !Icon ? (
                  <div key={idx} className="w-px h-6 bg-slate-100 mx-3" />
                ) : (
                  <button key={idx} className="p-2 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-slate-900 transition-colors">
                    <Icon size={18} />
                  </button>
                )
              )}
            </div>
            {/* Content Area */}
            <div className="p-8 flex-1">
              <textarea
                className="w-full h-full border-none focus:ring-0 resize-none min-h-[280px] leading-relaxed font-sans text-slate-800 outline-none"
                placeholder="Start writing..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
            </div>
            <div className="px-8 py-3 border-t border-slate-50 flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{wordCount} words</span>
              <span className="text-[10px] font-bold text-[#1d4ed8] flex items-center gap-1">
                <Clock size={10} /> ~{mins} min read
              </span>
            </div>
          </div>
        </div>

        {/* ── Sidebar ── */}
        <div className="space-y-6">
          <FeaturedImageCard featuredImage={featuredImage} setFeaturedImage={setFeaturedImage} />

          {/* Excerpt */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
            <h4 className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Post Excerpt</h4>
            <textarea
              className="w-full h-24 bg-slate-50 border-none rounded-xl text-xs p-3 focus:ring-1 ring-blue-500/20 resize-none outline-none"
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Short summary for SEO and previews..."
            />
          </div>

          {/* Metadata Preview */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
            <h4 className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Metadata Preview</h4>
            <div className="rounded-2xl border border-slate-100 overflow-hidden bg-slate-50">
              <div className="aspect-video bg-slate-100 overflow-hidden">
                {featuredImage
                  ? <img src={featuredImage} alt="OG Preview" className="w-full h-full object-cover" />
                  : <div className="w-full h-full flex items-center justify-center text-slate-300"><ImageIcon size={28} /></div>
                }
              </div>
              <div className="p-3 space-y-1">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">jyotiq.com</p>
                <p className="text-xs font-bold text-slate-800 line-clamp-1">{title || 'Untitled Post'}</p>
                <p className="text-[10px] text-slate-500 line-clamp-2 leading-relaxed">{excerpt || 'No excerpt provided.'}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-slate-50 rounded-xl px-3 py-2.5 text-center">
                <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wide mb-0.5">Reading</p>
                <p className="text-xs font-extrabold text-[#1e40af]">{mins} min</p>
              </div>
              <div className="bg-slate-50 rounded-xl px-3 py-2.5 text-center">
                <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wide mb-0.5">Words</p>
                <p className="text-xs font-extrabold text-slate-800">{wordCount}</p>
              </div>
            </div>
          </div>

          {/* Pro Tip */}
          <div className="bg-blue-50/50 rounded-2xl p-6 space-y-3">
            <h4 className="text-sm font-bold text-blue-900 flex items-center gap-2">
              <Lightbulb size={16} /> Pro Tip
            </h4>
            <p className="text-xs text-blue-700 leading-relaxed">
              Include specific planetary transits to increase the "Precision Score" of your content.
            </p>
          </div>
        </div>
      </div>

      <footer className="mt-2 flex flex-col gap-3 border-t border-[#e9edef] pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-[11px] font-medium text-[#667781]">
          <div className={`h-1.5 w-1.5 rounded-full ${loading ? 'animate-pulse bg-amber-500' : 'bg-[#1d4ed8]'}`} />
          {loading ? 'Saving…' : isEditMode ? `Post #${postId}` : 'Ready to publish'}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleSave(false)}
            disabled={loading}
            className="rounded-xl border border-[#e9edef] bg-white px-4 py-2.5 text-[12px] font-semibold text-[#111b21] transition-all hover:bg-[#f7f8fa] disabled:opacity-50"
          >
            {isEditMode ? 'Save changes' : 'Save draft'}
          </button>
          <button
            type="button"
            onClick={() => handleSave(true)}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl bg-[#1d4ed8] px-4 py-2.5 text-[12px] font-semibold text-white shadow-sm transition-all hover:bg-[#1e40af] disabled:opacity-50"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            {isEditMode ? 'Update and publish' : 'Publish'}
          </button>
        </div>
      </footer>

      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: '' })} />
      </SubPageWrapper>
    </PageWrapper>
  );
};

export default ContentEditor;