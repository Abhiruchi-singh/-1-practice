import React from 'react';
import {
  Languages,
  ChevronDown,
  Calendar,
  Clock,
  Info,
  MessageCircle,
  Mail,
  Link2,
  Rocket,
  Plus,
} from 'lucide-react';
import PageWrapper from '../Layout/PageWrapper';
import { SubPageWrapper } from '../ui';
import { useLanguage } from '../../i18n';

const ContentDistribution = () => {
  const { t } = useLanguage();
  return (
    <PageWrapper
      title={t('content.distributionTitle')}
      subtitle={t('content.distributionSubtitle')}
      icon={Rocket}
      contentClass="min-h-0"
    >
      <SubPageWrapper innerClassName="space-y-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="space-y-6 lg:col-span-7">
            <section className="space-y-6 rounded-2xl border border-[#e9edef] bg-white p-6 shadow-sm md:p-8">
              <div className="flex items-center gap-3 text-[#111b21]">
                <Languages size={22} className="text-[#1e40af]" />
                <h2 className="text-[15px] font-semibold">Content localization</h2>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[11px] font-medium text-[#667781]">Primary language</label>
                  <div className="relative">
                    <select className="w-full appearance-none rounded-xl border border-[#e9edef] bg-[#f0f2f5] py-3.5 pl-4 pr-10 text-[13px] font-medium text-[#111b21] outline-none transition-all focus:border-[#1d4ed8] focus:bg-white">
                      <option>English (United States)</option>
                    </select>
                    <ChevronDown size={16} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#8696a0]" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-medium text-[#667781]">Audience segment</label>
                  <div className="flex flex-wrap items-center gap-2">
                    {['B2B clients', 'Premium subs', 'Trial users'].map((tag, idx) => (
                      <button
                        key={tag}
                        type="button"
                        className={`rounded-full px-4 py-2.5 text-[12px] font-semibold transition-all ${
                          idx === 0
                            ? 'bg-[#1d4ed8] text-white shadow-sm'
                            : 'bg-[#f0f2f5] text-[#54656f] hover:bg-[#e9edef]'
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-dashed border-[#e9edef] text-[#8696a0] transition-all hover:border-[#93c5fd] hover:text-[#1d4ed8]"
                      aria-label="Add segment"
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </div>
              </div>
            </section>

            <section className="space-y-6 rounded-2xl border border-[#e9edef] bg-white p-6 shadow-sm md:p-8">
              <div className="flex items-center gap-3 text-[#111b21]">
                <Calendar size={22} className="text-[#1e40af]" />
                <h2 className="text-[15px] font-semibold">Release schedule</h2>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
                <div className="space-y-2">
                  <label className="text-[11px] font-medium text-[#667781]">Publish date</label>
                  <div className="relative">
                    <input
                      type="text"
                      defaultValue="05/24/2024"
                      className="w-full rounded-xl border border-[#e9edef] bg-[#f0f2f5] py-3.5 pl-12 pr-4 text-[13px] font-medium text-[#111b21] outline-none focus:border-[#1d4ed8] focus:bg-white"
                    />
                    <Calendar size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8696a0]" />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-medium text-[#667781]">Publish time</label>
                  <div className="relative">
                    <input
                      type="text"
                      defaultValue="09:00 AM"
                      className="w-full rounded-xl border border-[#e9edef] bg-[#f0f2f5] py-3.5 pl-12 pr-4 text-[13px] font-medium text-[#111b21] outline-none focus:border-[#1d4ed8] focus:bg-white"
                    />
                    <Clock size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#8696a0]" />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-[#93c5fd] bg-[#dbeafe] p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#1e40af] shadow-sm ring-1 ring-[#93c5fd]">
                  <Info size={18} />
                </div>
                <p className="text-[13px] font-medium leading-snug text-[#3b4a54]">
                  Scheduled for 14,200 active subscribers.
                </p>
              </div>
            </section>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <section className="space-y-6 rounded-2xl border border-[#e9edef] bg-white p-6 shadow-sm md:p-8">
              <h2 className="text-[15px] font-semibold text-[#111b21]">Quick distribution</h2>

              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'WhatsApp', icon: MessageCircle },
                  { label: 'Email', icon: Mail },
                  { label: 'Copy link', icon: Link2 },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    className="group flex flex-col items-center justify-center gap-2 rounded-2xl bg-[#f0f2f5] p-4 transition-all hover:bg-[#e9edef]"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#1d4ed8] shadow-sm transition-transform group-hover:scale-105">
                      <item.icon size={20} />
                    </div>
                    <span className="text-center text-[10px] font-semibold text-[#667781]">{item.label}</span>
                  </button>
                ))}
              </div>

              <div className="space-y-3 border-t border-[#f0f2f5] pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13px] font-semibold text-[#111b21]">Public access</h3>
                  <button
                    type="button"
                    className="flex h-7 w-14 items-center rounded-full bg-[#1d4ed8] p-0.5 transition-all"
                    aria-pressed="true"
                  >
                    <span className="ml-auto h-5 w-5 rounded-full bg-white shadow-sm" />
                  </button>
                </div>
                <p className="text-[11px] leading-relaxed text-[#667781]">
                  Enabling public access allows people without an account to open your share link.
                </p>
              </div>
            </section>

            <div className="group relative aspect-[4/3] overflow-hidden rounded-3xl shadow-md ring-1 ring-[#e9edef]">
              <img
                src="https://images.unsplash.com/photo-1543722530-d2c3201371e7?q=80&w=800&auto=format&fit=crop"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                alt="Mercury retrograde preview"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#111b21] via-[#111b21]/40 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 space-y-2 p-8">
                <span className="inline-block rounded-md bg-cyan-300/90 px-2.5 py-1 text-[10px] font-semibold text-[#111b21]">
                  Draft preview
                </span>
                <div>
                  <h3 className="text-xl font-semibold leading-tight text-white">The Mercury retrograde B2B report 2024</h3>
                  <p className="mt-1 text-[11px] font-medium text-white/80">Status: Ready to launch</p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                className="flex w-full items-center justify-center gap-3 rounded-2xl bg-[#1d4ed8] py-4 text-[15px] font-semibold text-white shadow-sm transition-all hover:bg-[#1e40af] active:scale-[0.99]"
              >
                Confirm and schedule
                <Rocket size={22} />
              </button>
              <p className="text-center text-[11px] font-medium text-[#667781]">
                By confirming, you agree to the{' '}
                <button type="button" className="font-semibold text-[#1e40af] underline underline-offset-2 hover:text-[#1e3a8a]">
                  distribution agreement
                </button>
                .
              </p>
            </div>
          </div>
        </div>
      </SubPageWrapper>
    </PageWrapper>
  );
};

export default ContentDistribution;
