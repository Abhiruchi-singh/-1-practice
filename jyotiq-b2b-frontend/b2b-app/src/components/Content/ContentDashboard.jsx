import React, { useState, useEffect } from 'react';
import {
  Plus, Filter, MoreHorizontal, FileText, CheckCircle2,
  Edit3, BarChart3, ChevronLeft, ChevronRight, Loader2,
} from 'lucide-react';
import contentService from '../../services/contentService';
import { useNavigate } from 'react-router-dom';
import PageWrapper, { ActionBtn } from '../Layout/PageWrapper';
import { StatCard, Card, Badge, Button, PageSection } from '../ui';
import { useLanguage } from '../../i18n/LanguageContext';

const ContentDashboard = () => {
  const { t } = useLanguage();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => { fetchPosts(); }, []);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      const res = await contentService.getPosts();
      let postsArray = [];
      if (Array.isArray(res)) {
        postsArray = Array.isArray(res[0]) ? res[0] : res;
      } else if (res?.data && Array.isArray(res.data)) {
        postsArray = Array.isArray(res.data[0]) ? res.data[0] : res.data;
      }
      setPosts(postsArray);
    } catch (err) {
      setError(t('content.failedLoadContent'));
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePublish = async (post) => {
    try {
      setLoading(true);
      if (post.status === 'PUBLISHED') {
        await contentService.unpublishPost(post.id);
      } else {
        await contentService.publishPost(post.id);
      }
      fetchPosts();
    } catch {
      alert(t('content.actionFailed'));
    } finally {
      setLoading(false);
    }
  };

  const publishedCount = posts.filter(p => p.status === 'PUBLISHED').length;
  const draftCount     = posts.filter(p => p.status !== 'PUBLISHED').length;

  const filtered = search.trim()
    ? posts.filter(p => (p.title || '').toLowerCase().includes(search.toLowerCase()))
    : posts;

  const statusLabel = (status) => (status === 'PUBLISHED' ? t('content.published') : t('content.draftLabel'));

  return (
    <PageWrapper
      title={t('content.dashboardTitle')}
      subtitle={t('content.dashboardSubtitle')}
      icon={FileText}
      searchQuery={search}
      onSearchChange={setSearch}
      searchPlaceholder={t('content.searchPlaceholder')}
      headerRight={
        <>
          <ActionBtn onClick={fetchPosts} title={t('common.refresh')}>
            <Loader2 size={16} className={loading ? 'animate-spin' : ''} />
          </ActionBtn>
          <button
            onClick={() => navigate('/dashboard/content-library')}
            className="h-9 px-4 rounded-full text-[12px] font-semibold text-[#1e40af] bg-[#dbeafe] hover:bg-[#bfdbfe] transition-colors"
          >
            {t('content.library')}
          </button>
          <Button variant="primary" size="md" onClick={() => navigate('/dashboard/create-content')}>
            <Plus size={14} />
            {t('common.create')}
          </Button>
        </>
      }
      contentClass="min-h-0"
    >
      <PageSection>
        {/* KPI strip */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard icon={FileText}    label={t('content.totalContent')}   value={posts.length}     accent="violet" />
          <StatCard icon={CheckCircle2} label={t('content.published')}      value={publishedCount}   accent="brand"  />
          <StatCard icon={Edit3}        label={t('content.drafts')}         value={draftCount}        accent="blue"  />
          <StatCard icon={BarChart3}    label={t('content.engagement')}     value={0}  accent="sky"  />
        </div>

        {/* Content table */}
        <Card padding="none" className="overflow-hidden">
          <div className="px-4 py-3.5 flex items-center justify-between border-b border-[#e9edef] bg-[#f8fafc]">
            <h3 className="text-[14px] font-semibold text-[#111b21]">{t('content.recentContent')}</h3>
            <button className="flex items-center gap-1.5 text-[11px] font-semibold text-[#667781] hover:text-[#1e40af] transition-colors">
              <Filter size={13} /> {t('common.filter')}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-[#f7f8fa]">
                  {[
                    t('content.tableTitle'),
                    t('content.tableType'),
                    t('content.tableCategory'),
                    t('common.status'),
                    t('common.date'),
                    t('common.actions'),
                  ].map(h => (
                    <th key={h} className="px-4 py-3 text-[10px] font-bold text-[#8696a0] uppercase tracking-wider whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f2f5]">
                {filtered.map((item, idx) => (
                  <tr key={item.id || idx} className="hover:bg-[#f7f8fa] transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-[#f0f2f5] overflow-hidden shrink-0">
                          {item.featured_image_url || item.featuredImageUrl ? (
                            <img src={item.featured_image_url || item.featuredImageUrl} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <FileText size={14} className="text-[#8696a0]" />
                            </div>
                          )}
                        </div>
                        <span className="text-[12px] font-semibold text-[#111b21] line-clamp-1">{item.title}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-[#667781]">{t('content.article')}</td>
                    <td className="px-4 py-3">
                      <span className="text-[10px] font-semibold text-[#1d4ed8]">
                        {item.category?.title || item.category_name || t('content.categoryGeneral')}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={item.status === 'PUBLISHED' ? 'success' : 'neutral'} size="sm">
                        {statusLabel(item.status)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-[#667781] whitespace-nowrap">
                      {new Date(item.createdAt || Date.now()).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleTogglePublish(item)}
                          className={`text-[10px] font-semibold px-2.5 py-1 rounded-full transition-colors ${
                            item.status === 'PUBLISHED'
                              ? 'bg-[#fef3c7] text-[#b45309] hover:bg-amber-100'
                              : 'bg-[#dbeafe] text-[#1e40af] hover:bg-[#bfdbfe]'
                          }`}
                        >
                          {item.status === 'PUBLISHED' ? t('content.unpublish') : t('content.publish')}
                        </button>
                        <button
                          onClick={() => navigate(`/dashboard/content-editor?slug=${item.slug}`)}
                          className="p-1.5 text-[#8696a0] hover:text-[#1e40af] hover:bg-[#dbeafe] rounded-lg transition-colors"
                          title={t('common.edit')}
                        >
                          <Edit3 size={13} />
                        </button>
                        <button className="p-1.5 text-[#8696a0] hover:text-[#111b21] rounded-lg transition-colors">
                          <MoreHorizontal size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && !loading && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-[12px] text-[#667781]">
                      {t('content.noContentFound')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-4 py-3 flex items-center justify-between border-t border-[#e9edef] bg-[#f8fafc]">
            <p className="text-[11px] text-[#8696a0]">
              {t('content.itemsCount').replace('{n}', String(filtered.length))}
            </p>
            <div className="flex items-center gap-1">
              <button className="w-7 h-7 flex items-center justify-center rounded-lg text-[#8696a0] hover:bg-[#e9edef] transition-colors">
                <ChevronLeft size={14} />
              </button>
              {[1, 2, 3].map(n => (
                <button key={n}
                  className={`w-7 h-7 rounded-lg text-[11px] font-bold transition-colors ${
                    n === 1 ? 'bg-[#1d4ed8] text-white' : 'text-[#667781] hover:bg-[#f0f2f5]'
                  }`}
                >
                  {n}
                </button>
              ))}
              <button className="w-7 h-7 flex items-center justify-center rounded-lg text-[#8696a0] hover:bg-[#e9edef] transition-colors">
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </Card>
      </PageSection>
    </PageWrapper>
  );
};

export default ContentDashboard;
