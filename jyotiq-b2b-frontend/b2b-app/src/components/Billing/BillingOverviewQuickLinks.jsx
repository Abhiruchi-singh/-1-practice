import React from 'react';
import { ArrowRight, ArrowUpCircle, BarChart3, Receipt, Shield } from 'lucide-react';
import { overviewTheme } from './billingOverviewTheme.js';

const LINKS = [
  {
    tabId: 'usage',
    icon: BarChart3,
    titleKey: 'quickLinkUsageTitle',
    titleFallback: 'Usage',
    descKey: 'quickLinkUsageDesc',
    descFallback: 'Track consumption against your plan limits.',
    color: 'text-[#1e40af]',
  },
  {
    tabId: 'invoices',
    icon: Receipt,
    titleKey: 'quickLinkInvoicesTitle',
    titleFallback: 'Invoices',
    descKey: 'quickLinkInvoicesDesc',
    descFallback: 'Download invoices and payment receipts.',
    color: 'text-[#6d28d9]',
  },
  {
    tabId: 'entitlements',
    icon: Shield,
    titleKey: 'quickLinkEntitlementsTitle',
    titleFallback: 'Plan access',
    descKey: 'quickLinkEntitlementsDesc',
    descFallback: 'See modules, features, and limits included.',
    color: 'text-[#1d4ed8]',
  },
  {
    tabId: 'upgrade',
    icon: ArrowUpCircle,
    titleKey: 'quickLinkUpgradeTitle',
    titleFallback: 'Upgrade',
    descKey: 'quickLinkUpgradeDesc',
    descFallback: 'Compare plans and grow your subscription.',
    color: 'text-[#b45309]',
  },
];

const BillingOverviewQuickLinks = ({ bt, onNavigate, variant = 'standalone' }) => {
  if (variant === 'tiles') {
    return (
      <div>
        <p className={overviewTheme.exploreEyebrow}>{bt('quickLinksTitle', 'Explore billing')}</p>
        <p className={overviewTheme.exploreSubtitle}>
          {bt('quickLinksSubtitle', 'Usage, invoices, access, and upgrades')}
        </p>
        <p className={overviewTheme.exploreDesc}>
          {bt(
            'quickLinksExploreDesc',
            'Tap any tile below to open that billing section and view details.',
          )}
        </p>

        <nav
          className="mt-3 grid grid-cols-2 gap-2"
          aria-label={bt('quickLinksTitle', 'Explore billing')}
        >
          {LINKS.map(
            ({ tabId, icon: Icon, titleKey, titleFallback, descKey, descFallback, color }) => (
              <button
                key={tabId}
                type="button"
                onClick={() => onNavigate(tabId)}
                className={overviewTheme.tile}
              >
                <div className={overviewTheme.tileIcon}>
                  <Icon size={18} className={color} strokeWidth={2.25} />
                </div>
                <span className={overviewTheme.exploreTileTitle}>{bt(titleKey, titleFallback)}</span>
                <span className={overviewTheme.exploreTileDesc}>{bt(descKey, descFallback)}</span>
              </button>
            ),
          )}
        </nav>
      </div>
    );
  }

  if (variant === 'sidebar') {
    return (
      <div>
        <h3 className="text-[13px] font-bold text-[#111b21]">
          {bt('quickLinksTitle', 'Explore billing')}
        </h3>
        <nav className="mt-4 grid grid-cols-2 gap-3" aria-label={bt('quickLinksTitle', 'Explore billing')}>
          {LINKS.map(({ tabId, icon: Icon, titleKey, titleFallback, color }) => (
            <button
              key={tabId}
              type="button"
              onClick={() => onNavigate(tabId)}
              className={overviewTheme.tile}
            >
              <div className={overviewTheme.tileIcon}>
                <Icon size={22} className={color} strokeWidth={2.25} />
              </div>
              <span className="text-[13px] font-bold text-[#111b21]">{bt(titleKey, titleFallback)}</span>
            </button>
          ))}
        </nav>
      </div>
    );
  }

  return (
    <div>
      <h3 className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-[#8696a0]">
        {bt('quickLinksTitle', 'Explore billing')}
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
        {LINKS.map(({ tabId, icon: Icon, titleKey, titleFallback, descKey, descFallback, color }) => (
          <button
            key={tabId}
            type="button"
            onClick={() => onNavigate(tabId)}
            className="group flex items-center gap-2.5 rounded-xl border border-[#e9edef] bg-white px-3.5 py-3 text-left hover:border-[#bfdbfe] hover:shadow-sm transition-all"
          >
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f8fafc] ${color}`}>
              <Icon size={16} strokeWidth={2.25} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-bold text-[#111b21] truncate">{bt(titleKey, titleFallback)}</p>
              <p className="mt-0.5 text-[10px] text-[#667781] line-clamp-2">{bt(descKey, descFallback)}</p>
            </div>
            <ArrowRight size={13} className="text-[#c5cdd3] group-hover:text-[#1d4ed8]" />
          </button>
        ))}
      </div>
    </div>
  );
};

export default BillingOverviewQuickLinks;
