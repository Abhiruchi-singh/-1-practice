import React, { useMemo, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Mail, Plus, RefreshCw, Settings, Wand2 } from 'lucide-react';
import { startFullEmailCreateTemplateTour } from '../../tour/emailCreateTemplateTour.js';
import { useNavigate } from 'react-router-dom';
import PageWrapper, { ActionBtn } from '../Layout/PageWrapper';
import { useLanguage } from '../../i18n';
function getEmailSectionFromPath(pathname) {
  if (pathname.includes('/dashboard/email/builder')) return 'builder';
  if (pathname.includes('/dashboard/email/create')) return 'create';
  if (pathname.includes('/dashboard/email/edit')) return 'edit';
  if (pathname.includes('/dashboard/email/send')) return 'send';
  return 'templates';
}

const SECTION_META = {
  templates: {
    titleKey: 'email.templateListTitle',
    subtitleKey: 'email.templateListSubtitle',
  },
  create: {
    titleKey: 'email.createTitle',
    subtitleKey: 'email.createSubtitle',
  },
  builder: {
    titleKey: 'email.advancedBuilderTitle',
    subtitleKey: 'email.advancedBuilderSubtitle',
  },
  edit: {
    titleKey: 'email.editTitle',
    subtitleKey: 'email.editSubtitle',
  },
  send: {
    titleKey: 'email.campaign.pageTitle',
    subtitleKey: 'email.campaign.pageSubtitle',
  },
};

export default function EmailLayout() {
  const { t, language } = useLanguage();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const section = getEmailSectionFromPath(pathname);
  const meta = SECTION_META[section] || SECTION_META.templates;

  const [searchQuery, setSearchQuery] = useState('');
  const [refreshToken, setRefreshToken] = useState(0);
  const [campaignSubtitle, setCampaignSubtitle] = useState('');
  const [startCampaignTour, setStartCampaignTour] = useState(null);

  const outletContext = useMemo(
    () => ({
      searchQuery,
      refreshToken,
      triggerRefresh: () => setRefreshToken((n) => n + 1),
      setCampaignSubtitle,
      setStartCampaignTour,
    }),
    [searchQuery, refreshToken],
  );

  const pageSubtitle =
    section === 'send' && campaignSubtitle ? campaignSubtitle : t(meta.subtitleKey);

  const showSearch = section === 'templates';

  return (
    <PageWrapper
      title={t(meta.titleKey)}
      subtitle={pageSubtitle}
      icon={Mail}
      searchQuery={showSearch ? searchQuery : undefined}
      onSearchChange={showSearch ? setSearchQuery : undefined}
      searchPlaceholder={t('common.searchPlaceholder')}
      contentClass="overflow-hidden"
      headerRight={
        <>
          <ActionBtn
            onClick={() => navigate('/dashboard/email/setup')}
            title={t('email.navSettings')}
          >
            <Settings size={16} />
          </ActionBtn>
          {section === 'create' && (
            <ActionBtn
              onClick={() => startFullEmailCreateTemplateTour({ t, language })}
              title={t('emailCreateTemplateTour.guidedTourTitle')}
            >
              <Wand2 size={16} />
            </ActionBtn>
          )}
          {section === 'send' && typeof startCampaignTour === 'function' && (
            <ActionBtn onClick={startCampaignTour} title={t('emailCampaignTour.guidedTourTitle')}>
              <Wand2 size={16} />
            </ActionBtn>
          )}
          {section === 'templates' && (
            <>
              <ActionBtn
                onClick={() => setRefreshToken((n) => n + 1)}
                title={t('email.refreshTemplates')}
              >
                <RefreshCw size={16} />
              </ActionBtn>
              <button
                type="button"
                onClick={() => navigate('/dashboard/email/create')}
                className="h-9 px-3.5 rounded-full bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-[12px] font-semibold transition-colors flex items-center gap-1.5 shrink-0"
              >
                <Plus size={14} />
                <span className="hidden sm:inline">{t('email.navCreate')}</span>
                <span className="sm:hidden">New</span>
              </button>
            </>
          )}
        </>
      }
    >
      <div className="flex flex-1 min-h-0 overflow-hidden bg-[#f0f2f5]">
        <Outlet context={outletContext} />
      </div>
    </PageWrapper>
  );
}
