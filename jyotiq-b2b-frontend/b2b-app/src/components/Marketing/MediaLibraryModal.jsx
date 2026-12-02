import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search, Loader2, FileText, Play, Image as ImageIcon, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../../i18n';
import {
  fetchTenantMedia,
  parseTenantMediaItems,
  getTenantMediaItemUrl,
  getTenantMediaItemLabel,
  getTenantMediaPagination,
} from '../../services/b2bUploadService.js';

export default function MediaLibraryModal({ isOpen, onClose, onSelect, headerType }) {
  const { ft } = useLanguage();
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');

  // Map headerType to fileType for the backend
  const getFileType = (type) => {
    if (type === 'IMAGE') return 'image';
    if (type === 'VIDEO') return 'video';
    if (type === 'DOCUMENT') return 'pdf'; // assuming document means pdf mostly for templates
    return null;
  };

  const loadMedia = async (pageIndex = 1, search = '') => {
    if (!isOpen) return;
    setIsLoading(true);
    setError(null);
    try {
      const type = getFileType(headerType);
      const res = await fetchTenantMedia({
        pageIndex,
        recordPerPage: 12,
        fileType: type,
      });
      const fetchedItems = parseTenantMediaItems(res);
      const pagination = getTenantMediaPagination(res);
      // Strict frontend filtering just in case the backend ignores the fileType parameter
      let filtered = fetchedItems;
      if (type) {
        filtered = filtered.filter(item => {
          const itemType = String(item.file_type || '').toLowerCase();
          if (type === 'pdf') {
            return itemType === 'pdf' || itemType === 'document';
          }
          return itemType === type;
        });
      }
      
      // Filter by search query if any
      if (search) {
        filtered = filtered.filter(item => 
          getTenantMediaItemLabel(item).toLowerCase().includes(search.toLowerCase())
        );
      }

      setItems(filtered);
      setTotalPages(pagination.totalPages);
      setPage(pageIndex);
    } catch (err) {
      console.error('Failed to fetch media library:', err);
      setError('Failed to load media library.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadMedia(1, searchQuery);
    }
  }, [isOpen, headerType]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (isOpen) loadMedia(1, searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  if (!isOpen) return null;

  const renderItemThumbnail = (item) => {
    const url = getTenantMediaItemUrl(item);
    const type = item.file_type || getFileType(headerType);

    if (type === 'video') {
      return (
        <div className="w-full h-full bg-[#111b21] flex items-center justify-center relative overflow-hidden group">
           <video src={url} className="absolute inset-0 w-full h-full object-cover opacity-60" />
           <Play size={24} className="text-white relative z-10" />
        </div>
      );
    }
    
    if (type === 'pdf' || type === 'document') {
      return (
        <div className="w-full h-full bg-[#f0f2f5] flex flex-col items-center justify-center text-[#111b21]">
          <FileText size={32} className="text-[#e53935]" />
          <span className="text-[10px] mt-2 font-medium">PDF</span>
        </div>
      );
    }

    // Default to image
    return (
      <img src={url} alt="media" className="w-full h-full object-cover" />
    );
  };

  return (
    <div className="fixed inset-0 z-[99999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden relative border border-[#e9edef]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e9edef] bg-[#f0f2f5]">
          <h2 className="text-[16px] font-semibold text-[#111b21]">Media Library</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#54656f] hover:bg-[#e9edef] hover:text-[#111b21] transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Search */}
        <div className="p-4 border-b border-[#e9edef] bg-white">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8696a0]" />
            <input
              type="text"
              placeholder="Search files..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-[#f0f2f5] border-none rounded-lg text-[14px] text-[#111b21] focus:ring-2 focus:ring-[#1d4ed8] focus:bg-white outline-none transition-all placeholder-[#8696a0]"
            />
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 bg-[#f0f2f5] min-h-[300px]">
          {isLoading && items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-[#667781]">
              <Loader2 size={32} className="animate-spin text-[#1d4ed8] mb-4" />
              <p className="text-[14px]">Loading library...</p>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center h-full text-[#f15c6d] font-medium">
              {error}
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-[#667781]">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4 shadow-sm">
                <ImageIcon size={32} className="text-[#aebac1]" />
              </div>
              <p className="text-[15px] font-medium text-[#111b21]">No media found</p>
              <p className="text-[13px] mt-1">Upload files to see them here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {items.map((item, idx) => {
                const url = getTenantMediaItemUrl(item);
                const label = getTenantMediaItemLabel(item);
                return (
                  <div
                    key={idx}
                    onClick={() => {
                      onSelect(url, item);
                      onClose();
                    }}
                    className="bg-white rounded-xl overflow-hidden shadow-sm border border-[#e9edef] hover:border-[#1d4ed8] hover:shadow-md transition-all cursor-pointer group flex flex-col h-[180px]"
                  >
                    <div className="h-[130px] w-full border-b border-[#e9edef] relative overflow-hidden">
                      {renderItemThumbnail(item)}
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                         <div className="w-10 h-10 bg-white/90 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transform scale-75 group-hover:scale-100 transition-all">
                            <CheckCircle2 size={24} className="text-[#1d4ed8]" />
                         </div>
                      </div>
                    </div>
                    <div className="p-2.5 flex-1 flex items-center">
                      <p className="text-[12px] font-medium text-[#111b21] truncate w-full" title={label}>
                        {label}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        
        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-[#e9edef] bg-white flex items-center justify-between">
            <button
              disabled={page <= 1}
              onClick={() => loadMedia(page - 1, searchQuery)}
              className="px-4 py-1.5 text-[13px] font-medium text-[#54656f] border border-[#e9edef] rounded hover:bg-[#f0f2f5] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="text-[13px] text-[#54656f] font-medium">
              Page {page} of {totalPages}
            </span>
            <button
              disabled={page >= totalPages}
              onClick={() => loadMedia(page + 1, searchQuery)}
              className="px-4 py-1.5 text-[13px] font-medium text-[#54656f] border border-[#e9edef] rounded hover:bg-[#f0f2f5] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
