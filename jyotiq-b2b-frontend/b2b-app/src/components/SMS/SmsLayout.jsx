import React, { useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowDown, MessageSquare, Plus, RefreshCw } from 'lucide-react';
import PageWrapper, { ActionBtn } from '../Layout/PageWrapper';
import { useLanguage } from '../../i18n';
import { SMS_ROUTES } from './constants/routes';

function getSmsSectionFromPath(pathname) {
  if (pathname.includes('/dashboard/sms/campaigns/create')) return 'createCampaign';
  if (pathname.includes('/dashboard/sms/campaigns')) return 'campaignList';
  if (pathname.includes('/dashboard/sms/logs')) return 'logs';
  return 'templates';
}

const SECTION_META = {
  templates: {
    titleKey: 'sms.templates.title',
    subtitleKey: 'sms.templates.subtitle',
  },
  createCampaign: {
    titleKey: 'sms.campaign.createTitle',
    subtitleKey: 'sms.campaign.createSubtitle',
  },
  campaignList: {
    titleKey: 'sms.campaign.listTitle',
    subtitleKey: 'sms.campaign.listSubtitle',
  },
  logs: {
    titleKey: 'sms.logs.title',
    subtitleKey: 'sms.logs.subtitle',
  },
};

export default function SmsLayout() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const section = getSmsSectionFromPath(pathname);
  const meta = SECTION_META[section] || SECTION_META.templates;

  const [searchQuery, setSearchQuery] = useState('');
  const [refreshToken, setRefreshToken] = useState(0);
  const [openBulkImport, setOpenBulkImport] = useState(false);

  const outletContext = useMemo(
    () => ({
      searchQuery,
      refreshToken,
      triggerRefresh: () => setRefreshToken((n) => n + 1),
      openBulkImport,
      setOpenBulkImport,
    }),
    [searchQuery, refreshToken, openBulkImport],
  );

  const showSearch = section === 'templates' || section === 'campaignList' || section === 'logs';

  return (
    <PageWrapper
      title={t(meta.titleKey)}
      subtitle={t(meta.subtitleKey)}
      icon={MessageSquare}
      searchQuery={showSearch ? searchQuery : undefined}
      onSearchChange={showSearch ? setSearchQuery : undefined}
      searchPlaceholder={
        section === 'campaignList'
          ? t('sms.campaign.searchPlaceholder')
          : section === 'logs'
            ? t('sms.logs.searchPlaceholder')
            : t('common.searchPlaceholder')
      }
      contentClass="overflow-hidden"
      headerRight={
        <>
          {section === 'templates' && (
            <>
              <ActionBtn
                onClick={() => setRefreshToken((n) => n + 1)}
                title={t('sms.templates.refresh')}
              >
                <RefreshCw size={16} />
              </ActionBtn>
              <button
                type="button"
                onClick={() => setOpenBulkImport(true)}
                className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#1d4ed8] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#1e40af]"
              >
                <ArrowDown size={14} strokeWidth={2.5} />
                <span className="hidden sm:inline">{t('sms.templates.importTemplates')}</span>
                <span className="sm:hidden">Import</span>
              </button>
            </>
          )}
          {section === 'campaignList' && (
            <>
              <ActionBtn
                onClick={() => setRefreshToken((n) => n + 1)}
                title={t('sms.campaign.refresh')}
              >
                <RefreshCw size={16} />
              </ActionBtn>
              <button
                type="button"
                onClick={() => navigate(SMS_ROUTES.createCampaign)}
                className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#1d4ed8] px-3.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#1e40af]"
              >
                <Plus size={14} />
                <span className="hidden sm:inline">{t('sms.campaign.createNew')}</span>
                <span className="sm:hidden">New</span>
              </button>
            </>
          )}
          {section === 'logs' && (
            <ActionBtn
              onClick={() => setRefreshToken((n) => n + 1)}
              title={t('sms.logs.refresh')}
            >
              <RefreshCw size={16} />
            </ActionBtn>
          )}
        </>
      }
    >
      <div className="flex min-h-0 flex-1 overflow-hidden bg-[#f0f2f5]">
        <Outlet context={outletContext} />
      </div>
    </PageWrapper>
  );
}
