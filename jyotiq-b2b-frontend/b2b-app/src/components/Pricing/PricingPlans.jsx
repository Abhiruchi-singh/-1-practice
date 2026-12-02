import React from 'react';
import { useLanguage } from '../../i18n';
import { usePricingCatalog } from '../../hooks/usePricingCatalog.js';
import PricingUpgradePanel from './PricingUpgradePanel.jsx';

const PricingPlans = ({ hideHeader = false }) => {
  const { t } = useLanguage();
  const catalog = usePricingCatalog();

  return (
    <div className="min-h-screen bg-white font-['Inter'] text-slate-900">
      {!hideHeader && (
        <nav className="px-10 py-6 border-b border-slate-50 flex justify-between items-center sticky top-0 bg-white/80 backdrop-blur-md z-50">
          <div className="flex items-center gap-1.5">
            <span className="text-xl font-extrabold tracking-tight">Jyotiq</span>
          </div>
          <div className="hidden md:flex items-center gap-10 text-[14px] font-medium text-slate-500">
            <a href="#" className="hover:text-slate-900 transition-colors">
              Product
            </a>
            <a href="#" className="hover:text-slate-900 transition-colors">
              Solutions
            </a>
            <a
              href="#"
              className="text-[#1e40af] font-bold border-b-2 border-blue-600 pb-1 translate-y-0.5"
            >
              Pricing
            </a>
            <a href="#" className="hover:text-slate-900 transition-colors">
              Resources
            </a>
          </div>
          <div className="flex items-center gap-6">
            <button type="button" className="text-[14px] font-bold text-slate-700">
              Sign In
            </button>
            <button
              type="button"
              className="bg-[#0061FF] text-white px-6 py-2.5 rounded-lg font-bold text-[14px] shadow-lg shadow-sm"
            >
              Get Started
            </button>
          </div>
        </nav>
      )}

      <main className={`max-w-[1240px] mx-auto px-6 ${hideHeader ? 'pt-6' : 'pt-16'} pb-16`}>
        {!hideHeader && (
          <div className="text-center mb-10">
            <h1 className="text-[28px] md:text-[36px] font-['Outfit'] font-bold text-slate-900 mb-2 leading-tight tracking-tight">
              {t('pricing.businessPlans')}
            </h1>
            <p className="text-[#64748B] text-[15px] max-w-[540px] mx-auto leading-relaxed">
              {t('pricing.businessPlansDesc')}
            </p>
          </div>
        )}

        <PricingUpgradePanel catalog={catalog} showTitle={hideHeader} />
      </main>

      {!hideHeader && (
        <footer className="bg-slate-50 pt-20 pb-16 px-10 border-t border-slate-100">
          <div className="max-w-[1240px] mx-auto">
            <div className="flex items-center gap-1.5 mb-10 opacity-60">
              <span className="text-[18px] font-extrabold tracking-tight">Jyotiq</span>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};

export default PricingPlans;
