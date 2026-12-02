import React, { useState, useEffect, useRef } from 'react';
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Quote,
  Link2,
  Image as ImageIcon,
  Code,
  Video,
  ChevronDown,
  X,
  Clock,
  Lightbulb,
  ExternalLink,
  Loader2,
  Tag as TagIcon,
  Upload,
  CheckCircle2,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import contentService from '../../services/contentService';
import { useNavigate } from 'react-router-dom';
import { getContentImageUploadUrl } from '../../config/apiEndpoints.js';

// ── Image Upload API ──────────────────────────────────────────────────────────
const uploadImage = async (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64 = reader.result; // includes data:image/...;base64,...
        const res = await fetch(getContentImageUploadUrl(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: base64 }),
        });
        const data = await res.json();
        if (data.status && data.url) resolve(data.url);
        else reject(new Error(data.message || 'Upload failed'));
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
};

// ── Toast Notification ────────────────────────────────────────────────────────
const Toast = ({ message, type, onClose }) => (
  <AnimatePresence>
    {message && (
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.95 }}
        className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl text-sm font-bold ${
          type === 'success'
            ? 'bg-emerald-600 text-white shadow-emerald-200'
            : type === 'error'
            ? 'bg-red-500 text-white shadow-red-200'
            : 'bg-[#1d4ed8] text-white shadow-sm'
        }`}
      >
        {type === 'success' ? <CheckCircle2 size={16} /> : type === 'error' ? <AlertCircle size={16} /> : <Loader2 size={16} className="animate-spin" />}
        {message}
        <button onClick={onClose} className="ml-2 opacity-70 hover:opacity-100">
          <X size={14} />
        </button>
      </motion.div>
    )}
  </AnimatePresence>
);

// ── Featured Image Upload Card ─────────────────────────────────────────────────
const FeaturedImageCard = ({ featuredImage, setFeaturedImage }) => {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = async (file) => {
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      setUploadError('Only JPG, PNG, WEBP, GIF allowed');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('File too large (max 5MB)');
      return;
    }
    setUploadError(null);
    setUploading(true);
    try {
      const url = await uploadImage(file);
      setFeaturedImage(url);
    } catch (err) {
      setUploadError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
      <h4 className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Featured Image</h4>

      {/* Preview */}
      {featuredImage && (
        <div className="relative aspect-video rounded-2xl overflow-hidden border border-slate-100 group">
          <img
            src={featuredImage}
            alt="Featured"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center gap-3">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-2 bg-white rounded-xl text-xs font-bold text-slate-800 hover:bg-slate-50 transition-all"
            >
              <RefreshCw size={12} /> Replace
            </button>
            <button
              onClick={() => setFeaturedImage('')}
              className="flex items-center gap-1.5 px-3 py-2 bg-red-500 rounded-xl text-xs font-bold text-white hover:bg-red-600 transition-all"
            >
              <X size={12} /> Remove
            </button>
          </div>
        </div>
      )}

      {/* Drop Zone */}
      {!featuredImage && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative aspect-video rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all ${
            dragOver
              ? 'border-blue-400 bg-blue-50'
              : 'border-slate-200 bg-slate-50 hover:border-[#93c5fd] hover:bg-blue-50/40'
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
              <p className="text-xs font-bold text-slate-600">
                Drag & drop or <span className="text-[#1e40af]">click to upload</span>
              </p>
              <p className="text-[10px] text-slate-400">JPG, PNG, WEBP · Max 5MB</p>
            </div>
          )}
        </div>
      )}

      {/* URL input as fallback */}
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

      {/* Error */}
      {uploadError && (
        <div className="flex items-center gap-2 text-[11px] font-semibold text-red-500 bg-red-50 px-3 py-2 rounded-xl">
          <AlertCircle size={12} /> {uploadError}
        </div>
      )}

      {/* Upload button when image exists */}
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

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={handleInputChange}
      />
    </div>
  );
};

// ── Word & Reading Time Util ──────────────────────────────────────────────────
const getReadingTime = (text) => {
  const wordCount = text?.replace(/<[^>]*>/g, '').split(/\s+/).filter(Boolean).length || 0;
  const mins = Math.max(1, Math.round(wordCount / 200));
  return { mins, wordCount };
};

// ── Main Component ────────────────────────────────────────────────────────────
const CreateContent = () => {
  const [title, setTitle] = useState('Healing Past Life Trauma');
  const [content, setContent] = useState('<p>This is my sample content...</p>');
  const [excerpt, setExcerpt] = useState('Quick guide to healing karmic patterns.');
  const [featuredImage, setFeaturedImage] = useState(
    ''
  );
  const [categories, setCategories] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState(1);
  const [tags, setTags] = useState(['Astrology', 'Healing', 'Karma']);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ message: '', type: '' });
  const navigate = useNavigate();

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: '', type: '' }), 4000);
  };

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await contentService.getCategories();
        const cats = Array.isArray(res) ? res : res.data && Array.isArray(res.data) ? res.data : [];
        setCategories(cats);
        if (cats.length > 0) setSelectedCategoryId(cats[0].id);
      } catch (err) {
        console.error('Failed to fetch categories');
      }
    };
    fetchCategories();
  }, []);

  const handleCreatePost = async (publish = false) => {
    if (!title.trim()) { showToast('Please enter a title', 'error'); return; }
    try {
      setLoading(true);
      showToast(publish ? 'Publishing content...' : 'Saving draft...', 'info');
      const postData = {
        tenantId: 1,
        categoryId: selectedCategoryId,
        title,
        slug: title.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, ''),
        excerpt,
        contentHtml: content,
        featuredImageUrl: featuredImage,
        seoTitle: title,
        seoDescription: excerpt,
        status: 'DRAFT',
        scheduledAt: null,
        tags: tags.join(','),
      };
      const result = await contentService.createPost(postData);
      if (result.id || result.status === 0 || result.responseCode === '00') {
        const actualPostId = result.id || (result.data && result.data.id);
        if (publish && actualPostId) {
          await contentService.publishPost(actualPostId);
          showToast('Content published successfully!', 'success');
        } else {
          showToast('Draft saved successfully!', 'success');
        }
        setTimeout(() => navigate('/dashboard/content-dashboard'), 1200);
      } else {
        showToast('Failed to save: ' + (result.message || 'Unknown error'), 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('An error occurred while saving.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const removeTag = (tagToRemove) => setTags(tags.filter((t) => t !== tagToRemove));

  const addTag = (e) => {
    if (e.key === 'Enter' && e.target.value.trim() !== '') {
      const newTag = e.target.value.trim();
      if (!tags.includes(newTag)) setTags([...tags, newTag]);
      e.target.value = '';
    }
  };

  const { mins, wordCount } = getReadingTime(content);

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-6 max-w-7xl mx-auto space-y-5">

      {/* ── Header ── */}
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Content Editor</h1>
            <p className="text-slate-500 text-xs">Crafting precision astrological insights.</p>
          </div>
          {loading && <Loader2 className="animate-spin text-[#1e40af]" size={20} />}
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-widest mb-1">Language</p>
          <button className="text-[#1e40af] font-bold text-sm flex items-center gap-1">English</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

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
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.title}</option>
                  ))}
                  {categories.length === 0 && <option value="1">Astrology Guides</option>}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-blue-400" />
              </div>

              {/* Tags */}
              {tags.map((tag) => (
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
            {/* Word count footer */}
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

          {/* Featured Image Upload Card — upgraded */}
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
            {/* OG-style card preview */}
            <div className="rounded-2xl border border-slate-100 overflow-hidden bg-slate-50">
              <div className="aspect-video bg-slate-100 overflow-hidden">
                {featuredImage ? (
                  <img src={featuredImage} alt="OG Preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-300">
                    <ImageIcon size={28} />
                  </div>
                )}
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
              Include specific planetary transits in your content to increase its "Precision Score"
            </p>
          </div>
        </div>
      </div>

      {/* ── Footer Actions ── */}
      <footer className="flex items-center justify-between pt-6 border-t border-slate-200 mt-6">
        <div className="flex items-center gap-2 text-[10px] text-slate-400 font-medium">
          <div className={`w-1.5 h-1.5 rounded-full ${loading ? 'bg-orange-500 animate-pulse' : 'bg-emerald-500'}`} />
          {loading ? 'Processing...' : 'Ready to Publish'}
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => handleCreatePost(false)}
            disabled={loading}
            className="px-6 py-2.5 rounded-2xl border border-slate-200 font-bold text-slate-700 text-xs hover:bg-slate-50 transition-all disabled:opacity-50"
          >
            Save Draft
          </button>
          <button
            onClick={() => handleCreatePost(true)}
            disabled={loading}
            className="px-6 py-2.5 rounded-2xl bg-[#1d4ed8] text-white font-bold text-xs shadow-lg shadow-sm hover:bg-[#1e40af] hover:-translate-y-0.5 transition-all disabled:opacity-50 flex items-center gap-2"
          >
            {loading && <Loader2 size={13} className="animate-spin" />}
            Publish Content
          </button>
        </div>
      </footer>

      {/* ── Toast ── */}
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: '' })} />
    </div>
  );
};

export default CreateContent;