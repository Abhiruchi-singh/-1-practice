import React from 'react';
import {
  Eye,
  Share2,
  Clock,
  ArrowUpRight,
  BarChart2,
} from 'lucide-react';
import { motion } from 'framer-motion';
import PageWrapper from '../Layout/PageWrapper';
import { SubPageWrapper } from '../ui';
import { useLanguage } from '../../i18n';

const MetricCard = ({ icon: Icon, label, value, trend, trendValue }) => (
  <motion.div
    whileHover={{ y: -2 }}
    className="group relative overflow-hidden rounded-2xl border border-[#e9edef] bg-white p-6 shadow-sm"
  >
    <div className="mb-4 flex items-start justify-between">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#dbeafe] text-[#1e40af] transition-colors group-hover:bg-[#1d4ed8] group-hover:text-white">
        <Icon size={20} />
      </div>
      <div
        className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold ${
          trend === 'up' ? 'bg-[#dbeafe] text-[#1e40af]' : 'bg-[#dbeafe] text-[#1e40af]'
        }`}
      >
        <ArrowUpRight size={12} />
        {trendValue}
      </div>
    </div>
    <div className="space-y-1">
      <p className="text-[12px] font-medium text-[#667781]">{label}</p>
      <h3 className="text-2xl font-semibold tracking-tight text-[#111b21]">{value}</h3>
    </div>
    <div className="absolute bottom-0 left-0 h-0.5 w-1/3 bg-[#1d4ed8] transition-all duration-500 group-hover:w-full" />
  </motion.div>
);

const ContentPerformance = () => {
  const { t } = useLanguage();
  const chartData = [
    { month: 'Jan', views: 40, shares: 70 },
    { month: 'Feb', views: 55, shares: 45 },
    { month: 'Mar', views: 75, shares: 60 },
    { month: 'Apr', views: 90, shares: 80 },
    { month: 'May', views: 65, shares: 70 },
    { month: 'Jun', views: 85, shares: 95 },
  ];

  const recentContent = [
    {
      title: "Saturn's transit: a guide for B2B growth",
      date: 'Published 3 days ago · Professional blog',
      views: '42,500',
      engagement: '8.4%',
      status: 'Viral',
      statusColor: 'bg-[#dbeafe] text-[#1e40af]',
      img: 'https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?q=80&w=100&h=100&auto=format&fit=crop',
    },
    {
      title: 'Quarterly astral forecast: finance sector',
      date: 'Published 1 week ago · Market analysis',
      views: '31,200',
      engagement: '6.2%',
      status: 'Stable',
      statusColor: 'bg-[#e8f4fb] text-[#1565c0]',
      img: 'https://images.unsplash.com/photo-1543286386-7a3930d46a61?q=80&w=100&h=100&auto=format&fit=crop',
    },
    {
      title: 'Precision timing: launching tech products',
      date: 'Published 10 days ago · Whitepaper',
      views: '28,900',
      engagement: '12.1%',
      status: 'Trending',
      statusColor: 'bg-cyan-50 text-cyan-700',
      img: 'https://images.unsplash.com/photo-1516110833967-0b5716ca1387?q=80&w=100&h=100&auto=format&fit=crop',
    },
    {
      title: 'Astrology in modern HR: recruitment angle',
      date: 'Published 14 days ago · Thought leadership',
      views: '19,400',
      engagement: '4.5%',
      status: 'Ending soon',
      statusColor: 'bg-[#f0f2f5] text-[#667781]',
      img: 'https://images.unsplash.com/photo-1521791136064-7986c2920216?q=80&w=100&h=100&auto=format&fit=crop',
    },
  ];

  return (
    <PageWrapper
      title={t('content.performanceTitle')}
      subtitle={t('content.performanceSubtitle')}
      icon={BarChart2}
      contentClass="min-h-0"
      headerRight={
        <div className="flex rounded-xl border border-[#e9edef] bg-white p-0.5 shadow-sm">
          {['Last 30 days', 'Last quarter', 'Yearly'].map((item, idx) => (
            <button
              key={item}
              type="button"
              className={`rounded-lg px-3 py-2 text-[11px] font-semibold transition-all ${
                idx === 0 ? 'bg-[#dbeafe] text-[#1e40af] shadow-sm' : 'text-[#667781] hover:text-[#111b21]'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      }
    >
      <SubPageWrapper innerClassName="space-y-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
          <MetricCard icon={Eye} label="Total views" value="245k" trend="up" trendValue="+12.5%" />
          <MetricCard icon={Share2} label="Shares" value="12k" trend="up" trendValue="+4.2%" />
          <MetricCard icon={Clock} label="Avg. read time" value="4.5m" trend="up" trendValue="+0.6m" />
        </div>

        <section className="space-y-8 rounded-2xl border border-[#e9edef] bg-white p-6 shadow-sm md:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <h2 className="text-[15px] font-semibold text-[#111b21]">Engagement trends</h2>
              <p className="mt-1 text-[12px] font-medium text-[#667781]">Views and shares over time</p>
            </div>
            <div className="flex items-center gap-5">
              <div className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full bg-[#1d4ed8]" />
                <span className="text-[11px] font-medium text-[#667781]">Views</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full bg-blue-200" />
                <span className="text-[11px] font-medium text-[#667781]">Shares</span>
              </div>
            </div>
          </div>

          <div className="flex h-[260px] items-end justify-between gap-2 px-2 pt-6 sm:gap-4">
            {chartData.map((data) => (
              <div key={data.month} className="flex h-full flex-1 flex-col items-center justify-end gap-3">
                <div className="relative flex h-full w-full max-w-[52px] flex-col items-center justify-end sm:max-w-[60px]">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${data.views}%` }}
                    className="absolute bottom-0 z-10 w-full rounded-md bg-[#1d4ed8] shadow-sm"
                  />
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${data.shares}%` }}
                    className="absolute bottom-0 w-full rounded-md bg-blue-100"
                  />
                </div>
                <span className="text-[10px] font-semibold text-[#8696a0]">{data.month}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-[#e9edef] bg-white shadow-sm">
          <div className="flex flex-col gap-2 border-b border-[#f0f2f5] p-5 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-[15px] font-semibold text-[#111b21]">Top performing content</h2>
            <button
              type="button"
              className="text-left text-[12px] font-semibold text-[#1e40af] hover:underline"
            >
              View all content
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-[#f8fafc]">
                  <th className="px-5 py-3 text-[11px] font-semibold text-[#667781] sm:px-8">Content title</th>
                  <th className="px-5 py-3 text-center text-[11px] font-semibold text-[#667781] sm:px-8">Views</th>
                  <th className="px-5 py-3 text-center text-[11px] font-semibold text-[#667781] sm:px-8">Engagement</th>
                  <th className="px-5 py-3 text-center text-[11px] font-semibold text-[#667781] sm:px-8">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0f2f5]">
                {recentContent.map((content) => (
                  <tr key={content.title} className="transition-colors hover:bg-[#f7f8fa]">
                    <td className="px-5 py-4 sm:px-8 sm:py-5">
                      <div className="flex items-center gap-3">
                        <img
                          src={content.img}
                          alt=""
                          className="h-11 w-11 rounded-xl object-cover shadow-sm ring-1 ring-[#e9edef]"
                        />
                        <div>
                          <h4 className="text-[13px] font-semibold text-[#111b21]">{content.title}</h4>
                          <p className="text-[11px] font-medium text-[#667781]">{content.date}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-center text-[13px] font-semibold text-[#3b4a54] sm:px-8 sm:py-5">
                      {content.views}
                    </td>
                    <td className="px-5 py-4 text-center text-[13px] font-semibold text-[#3b4a54] sm:px-8 sm:py-5">
                      {content.engagement}
                    </td>
                    <td className="px-5 py-4 text-center sm:px-8 sm:py-5">
                      <span className={`inline-block rounded-lg px-2 py-1 text-[10px] font-semibold ${content.statusColor}`}>
                        {content.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </SubPageWrapper>
    </PageWrapper>
  );
};

export default ContentPerformance;
