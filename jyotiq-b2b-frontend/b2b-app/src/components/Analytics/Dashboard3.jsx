import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  MessageSquare,
  Phone,
  Send,
  Sparkles,
  Users,
} from 'lucide-react';
import { FaEnvelope, FaInstagram, FaWhatsapp } from 'react-icons/fa6';
import PageWrapper from '../Layout/PageWrapper';
import { useBookingAnalytics } from './hooks/useBookingAnalytics.js';
import DashboardDateRangeToolbar, {
  DEFAULT_FILTER_MODE,
  getDateRangeForFilterMode,
  getDefaultDashboardDateRange,
} from './DashboardDateRangeToolbar.jsx';
import { useTenantDefaults } from '../../stores/tenantDefaultsStore.js';
import marketingService from '../../services/marketingService';
import { useLanguage } from '../../i18n';

const LOCALE_BY_LANG = { en: 'en-US', hi: 'hi-IN', pt: 'pt-BR', es: 'es-ES' };

const channels = [
  { name: 'WhatsApp', icon: FaWhatsapp, color: '#16a34a', sent: '1,420', conversations: '1,032', leads: '302', bookings: '183', rate: '17.7%', revenue: '$16,240', width: 70 },
  { name: 'AI Calling', icon: Phone, color: '#7c3aed', sent: '842', conversations: '512', leads: '186', bookings: '94', rate: '18.4%', revenue: '$8,760', width: 52, badge: 'New' },
  { name: 'SMS', icon: MessageSquare, color: '#2563eb', sent: '2,840', conversations: '246', leads: '89', bookings: '52', rate: '11.2%', revenue: '$4,180', width: 82 },
  { name: 'Email', icon: FaEnvelope, color: '#9333ea', sent: '4,210', conversations: '612', leads: '124', bookings: '61', rate: '10.0%', revenue: '$5,830', width: 92 },
  { name: 'Instagram / FB', icon: FaInstagram, color: '#db2777', sent: '630', conversations: '412', leads: '92', bookings: '43', rate: '10.4%', revenue: '$3,590', width: 44 },
];

const campaigns = [
  ['Teeth Whitening Offer', FaWhatsapp, '#16a34a', '580', '312 (53.8%)', '98', '54', '17.3%', '$4,860', 'Active'],
  ['Implant Consultation Drive', Phone, '#7c3aed', '368', '214 (58.2%)', '86', '32', '14.9%', '$4,120', 'Active'],
  ['Monthly Checkup Reminder', MessageSquare, '#2563eb', '1,120', '132 (11.8%)', '46', '28', '20.6%', '$2,240', 'Active'],
  ['Orthodontic Braces Campaign', FaInstagram, '#db2777', '630', '412 (65.4%)', '92', '43', '10.4%', '$3,590', 'Paused'],
  ['Post Treatment Feedback', FaEnvelope, '#9333ea', '980', '198 (20.2%)', '38', '15', '7.6%', '$1,320', 'Active'],
];

const channelIcons = { whatsapp: FaWhatsapp, sms: MessageSquare, email: FaEnvelope };

const mergeChannelData = (analyticsChannels) => channels.map((fallback) => {
  const key = fallback.name.toLowerCase().startsWith('whatsapp') ? 'whatsapp' : fallback.name.toLowerCase();
  const live = analyticsChannels.find((channel) => channel.channelKey === key);
  if (!live) return fallback;
  return {
    ...fallback,
    icon: channelIcons[key] || fallback.icon,
    sent: live.sent.toLocaleString(),
    conversations: live.responded.toLocaleString(),
    leads: live.clicked.toLocaleString(),
    bookings: '—',
    rate: `${live.responseRate}%`,
    revenue: '—',
    width: Math.min(100, live.deliveryRate),
  };
});

const StatCard = ({ icon: Icon, label, value, change, tone }) => (
  <div className="d3-stat-card">
    <div className={`d3-stat-icon ${tone}`}>{React.createElement(Icon, { size: 19, strokeWidth: 2 })}</div>
    <div className="d3-stat-copy"><span>{label}</span><strong>{value}</strong></div>
    <div className="d3-stat-change">↑ {change} <small>vs last 7 days</small></div>
  </div>
);

const Panel = ({ title, action, children, className = '' }) => (
  <section className={`d3-panel ${className}`}>
    <header className="d3-panel-header"><h2>{title}</h2>{action && <button type="button">{action} <ArrowRight size={14} /></button>}</header>
    {children}
  </section>
);

const ChannelTable = ({ rows = channels }) => (
  <div className="d3-table-wrap"><table className="d3-table d3-channel-table"><thead><tr><th>Channel</th><th>Sent /<br />Delivered</th><th>Conversations /<br />Responses</th><th>Leads</th><th>Bookings</th><th>Conversion<br />Rate</th><th>Revenue</th></tr></thead><tbody>
    {rows.map(({ name, icon: Icon, color, sent, conversations, leads, bookings, rate, revenue, width, badge }) => <tr key={name}>
      <td><span className="d3-channel-name">{React.createElement(Icon, { size: 16, style: { color } })} {name} {badge && <em>{badge}</em>}</span></td>
      <td><b>{sent}</b><i className="d3-meter"><span style={{ width: `${width}%`, background: color }} /></i></td>
      <td><b>{conversations}</b><i className="d3-meter"><span style={{ width: `${Math.max(20, width - 12)}%`, background: color }} /></i></td>
      <td><b>{leads}</b><i className="d3-meter"><span style={{ width: '38%', background: '#65a30d' }} /></i></td>
      <td><b>{bookings}</b><i className="d3-meter"><span style={{ width: '24%', background: '#65a30d' }} /></i></td>
      <td>{rate}</td><td>{revenue}</td>
    </tr>)}
  </tbody></table><button className="d3-outline-btn" type="button">View Channel Analytics <ArrowRight size={14} /></button></div>
);

const CallingOverview = () => (
  <Panel title="AI Calling Overview" action="View AI Calling Dashboard">
    <div className="d3-mini-stats">{[['Total Calls', '842', '21.3%'], ['Connected Calls', '512', '22.1%'], ['Avg. Call Duration', '02:48', '8.7%'], ['Success Rate', '60.9%', '3.6%']].map(([label, value, change]) => <div key={label}><span>{label}</span><strong>{value}</strong><small>↑ {change}</small></div>)}</div>
    <h3 className="d3-subheading">Top AI Call Campaigns</h3>
    <table className="d3-table d3-campaign-mini"><thead><tr><th>Campaign</th><th>Calls</th><th>Connected</th><th>Leads</th><th>Bookings</th><th>Success Rate</th></tr></thead><tbody>{[['Booking Reminders', '256', '186', '72', '48', '72.1%'], ['Lead Generation', '368', '214', '86', '32', '58.7%'], ['Follow Up – Missed', '142', '78', '18', '10', '54.9%'], ['Post Service Feedback', '76', '34', '10', '4', '44.7%']].map(row => <tr key={row[0]}>{row.map((cell, i) => <td key={`${row[0]}-${i}`}>{cell}</td>)}</tr>)}</tbody></table>
  </Panel>
);

const Reminders = () => <Panel title="Upcoming Reminders" action="View all" className="d3-side-panel"><div className="d3-reminders">{[['WhatsApp Reminder', 'John Smith', 'Today, 10:00 AM', FaWhatsapp, 'green'], ['AI Call Follow Up', 'Priya Mehta', 'Today, 11:30 AM', Phone, 'purple'], ['SMS Reminder', 'Rohan Sharma', 'Today, 02:00 PM', MessageSquare, 'blue'], ['Email Follow Up', 'Anita Patel', 'Tomorrow, 09:00 AM', FaEnvelope, 'pink'], ['WhatsApp Reminder', 'Neha Verma', 'Tomorrow, 10:30 AM', FaWhatsapp, 'green']].map(([title, person, time, Icon, tone]) => <div className="d3-reminder" key={`${title}-${person}`}><span className={`d3-round-icon ${tone}`}>{React.createElement(Icon, { size: 17 })}</span><div><b>{title}</b><span>{person}</span><small>{time}</small></div></div>)}</div></Panel>;

const Activity = () => <Panel title="Recent Activity" action="View all" className="d3-side-panel"><div className="d3-activity">{[['AI call connected with +1 (555) 123-4567', 'Campaign: Lead Generation', '2m ago', Phone, 'purple'], ['Appointment booked: John Smith', 'Teeth Cleaning – May 21, 10:00 AM', '15m ago', CalendarDays, 'orange'], ['WhatsApp message sent', 'Campaign: Offer Campaign', '23m ago', FaWhatsapp, 'green'], ['Email opened by Priya Mehta', 'Campaign: Follow Up', '45m ago', FaEnvelope, 'pink'], ['SMS delivered to Rohan Sharma', 'Campaign: Appointment Reminder', '1h ago', MessageSquare, 'blue']].map(([title, sub, time, Icon, tone]) => <div className="d3-activity-row" key={title}><span className={`d3-round-icon ${tone}`}>{React.createElement(Icon, { size: 15 })}</span><div><b>{title}</b><small>{sub}</small></div><time>{time}</time></div>)}</div><button className="d3-activity-btn" type="button">View all activity <ArrowRight size={14} /></button></Panel>;

const Dashboard3 = () => {
  const tenantDefaults = useTenantDefaults();
  const { language, t } = useLanguage();
  const [filterMode, setFilterMode] = useState(DEFAULT_FILTER_MODE);
  const [customRange, setCustomRange] = useState(getDefaultDashboardDateRange);
  const analyticsRange = filterMode === 'custom' ? customRange : getDateRangeForFilterMode(filterMode);
  const { bookingOverview, channels: analyticsChannels } = useBookingAnalytics({
    fromDate: analyticsRange.from,
    toDate: analyticsRange.to,
    currencyCode: tenantDefaults.currencyCode,
  });
  const [liveCampaigns, setLiveCampaigns] = useState([]);
  const dateLocale = LOCALE_BY_LANG[language] || 'en-US';
  const presetLabels = useMemo(() => ({
    today: t('analytics.datePresetToday'),
    weekly: t('analytics.datePresetWeekly'),
    monthly: t('analytics.datePresetMonthly'),
    custom: t('analytics.datePresetCustom'),
  }), [t]);

  useEffect(() => {
    let cancelled = false;
    marketingService.getCampaigns()
      .then((response) => {
        if (!cancelled) setLiveCampaigns(Array.isArray(response?.data) ? response.data : []);
      })
      .catch(() => {
        if (!cancelled) setLiveCampaigns([]);
      });
    return () => { cancelled = true; };
  }, []);

  const channelRows = useMemo(() => mergeChannelData(analyticsChannels), [analyticsChannels]);
  const totalConversations = analyticsChannels.reduce((sum, channel) => sum + channel.responded, 0);
  const stats = {
    leads: bookingOverview?.uniqueClients ?? 0,
    conversations: totalConversations,
    calls: bookingOverview?.visitsCount ?? 0,
    appointments: bookingOverview?.totalOrders ?? 0,
    revenue: bookingOverview?.grossRevenue ?? 0,
    conversion: bookingOverview?.completionRate ?? 0,
  };
  const campaignRows = liveCampaigns.length ? liveCampaigns.slice(0, 5).map((campaign) => [
    campaign.name || campaign.campaign_name || 'Campaign',
    channelIcons[String(campaign.channel || '').toLowerCase()] || FaWhatsapp,
    '#16a34a',
    String(campaign.sent || campaign.sent_count || 0),
    String(campaign.responses || campaign.responded || 0),
    String(campaign.leads || 0),
    String(campaign.bookings || 0),
    `${campaign.conversion_rate || 0}%`,
    campaign.revenue || '—',
    campaign.status || 'Active',
  ]) : campaigns;

  return (
  <PageWrapper
    title={<div className="d3-chrome-welcome"><strong>Good morning, Amit!</strong><span>Here's what's happening with your business today.</span></div>}
    headerToolbar={(
      <DashboardDateRangeToolbar
        filterMode={filterMode}
        onFilterModeChange={setFilterMode}
        customRange={customRange}
        onCustomRangeChange={setCustomRange}
        dateLocale={dateLocale}
        presetLabels={presetLabels}
        ariaLabel={t('analytics.dateRangePickerAria')}
        labelTabFrom={t('analytics.dateTabFrom')}
        labelTabTo={t('analytics.dateTabTo')}
        labelPrevMonth={t('analytics.prevMonth')}
        labelNextMonth={t('analytics.nextMonth')}
      />
    )}
    contentClass="overflow-auto"
  >
    <div className="d3-page"><style>{styles}</style>
      <div className="d3-stats"><StatCard icon={Users} label="New Leads" value={stats.leads.toLocaleString()} change="—" tone="orange" /><StatCard icon={MessageSquare} label="Conversations" value={stats.conversations.toLocaleString()} change="—" tone="green" /><StatCard icon={Phone} label="AI Calls" value={stats.calls.toLocaleString()} change="—" tone="purple" /><StatCard icon={CalendarDays} label="Appointments Booked" value={stats.appointments.toLocaleString()} change="—" tone="orange" /><StatCard icon={Send} label="Revenue" value={stats.revenue.toLocaleString()} change="—" tone="green" /><StatCard icon={Check} label="Conversion Rate" value={`${stats.conversion}%`} change="—" tone="blue" /></div>
      <div className="d3-main-grid"><div className="d3-content"><div className="d3-two-col"><Panel title={<>Channel Performance <small>(This Week)</small></>}><ChannelTable rows={channelRows} /></Panel><CallingOverview /></div><Panel title="Customer Journey Overview" action="All Channels"><div className="d3-journey">{[['Leads Captured', stats.leads.toLocaleString(), Users, 'orange'], ['Conversations', stats.conversations.toLocaleString(), MessageSquare, 'green'], ['Interested', stats.calls.toLocaleString(), Sparkles, 'blue'], ['Appointments Booked', stats.appointments.toLocaleString(), CalendarDays, 'orange'], ['Appointments Completed', String(bookingOverview?.statusBreakdown.find((item) => item.key === 'orders_completed')?.value || 0), Check, 'green']].map(([label, value, Icon, tone], i) => <React.Fragment key={label}><div className="d3-journey-step"><span className={`d3-round-icon ${tone}`}>{React.createElement(Icon, { size: 18 })}</span><small>{label}</small><strong>{value}</strong>{i > 0 && i < 4 && <em>{i === 1 ? '65.4%' : i === 2 ? '27.0%' : '95.0%'}</em>}</div>{i < 4 && <ArrowRight className="d3-journey-arrow" size={18} />}</React.Fragment>)}</div></Panel><Panel title="Top Performing Campaigns" action="View all"><div className="d3-table-wrap"><table className="d3-table d3-performance"><thead><tr><th>Campaign Name</th><th>Channel</th><th>Sent / Delivered</th><th>Responses</th><th>Leads</th><th>Bookings</th><th>Conversion Rate</th><th>Revenue</th><th>Status</th></tr></thead><tbody>{campaignRows.map(([name, Icon, color, ...cells]) => <tr key={name}><td><b>{name}</b></td><td>{React.createElement(Icon, { size: 15, style: { color } })}</td>{cells.slice(0, 6).map((cell, i) => <td key={i}>{cell}</td>)}<td><span className={`d3-status ${cells[6] === 'Paused' ? 'paused' : ''}`}>{cells[6]}</span></td></tr>)}</tbody></table></div></Panel></div><aside className="d3-rail"><Reminders /><Activity /></aside></div>
      <div className="d3-insight"><Sparkles size={20} /><span><b>AI Insight:</b> Your AI Calling campaign “Booking Reminders” has the highest success rate (72.1%). Consider increasing call attempts during 10 AM – 1 PM for better connect rates.</span><button type="button">View Insights</button></div>
    </div>
  </PageWrapper>
  );
};

const styles = `
.d3-chrome-welcome{display:flex;flex-direction:column;justify-content:center;line-height:1.15}.d3-chrome-welcome strong{font-size:16px;font-weight:700;letter-spacing:-.02em;color:#0f172a}.d3-chrome-welcome span{margin-top:4px;font-size:11px;font-weight:400;color:#64748b}.d3-page{min-height:100%;padding:24px 32px 26px;background:linear-gradient(135deg,#fbfcff 0%,#f8f9fd 55%,#f4f2ff 100%);color:#111827;font-family:Inter,ui-sans-serif,system-ui,sans-serif}.d3-welcome{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px}.d3-welcome h1{font-size:22px;line-height:1.2;margin:0;font-weight:700;letter-spacing:-.03em}.d3-welcome h1 span{font-size:19px}.d3-welcome p{margin:5px 0 0;color:#64748b;font-size:13px}.d3-toolbar{display:flex;gap:10px;align-items:center}.d3-toolbar button{height:36px;border:1px solid #e2e8f0;background:#fff;border-radius:8px;padding:0 14px;display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;color:#1e293b;box-shadow:0 1px 2px #0f172a08}.d3-toolbar .d3-bell{width:38px;padding:0;justify-content:center;position:relative}.d3-bell sup{position:absolute;right:3px;top:2px;background:#ef4444;color:white;border-radius:99px;font-size:9px;min-width:14px;height:14px;line-height:14px}.d3-toolbar .d3-create{background:#5b35df;color:#fff;border-color:#5b35df;padding:0 16px}.d3-stats{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px;margin-bottom:14px}.d3-stat-card,.d3-panel{background:#fff;border:1px solid #e7eaf0;border-radius:11px;box-shadow:0 3px 12px #1e293b07}.d3-stat-card{min-height:108px;padding:16px;display:grid;grid-template-columns:40px 1fr;grid-template-rows:auto auto;gap:9px 10px}.d3-stat-icon,.d3-round-icon{display:flex;align-items:center;justify-content:center;border-radius:11px}.d3-stat-icon{width:40px;height:40px;grid-row:1/3}.d3-stat-icon.orange,.d3-round-icon.orange{color:#f97316;background:#fff3e5}.d3-stat-icon.green,.d3-round-icon.green{color:#16a34a;background:#eaf9f0}.d3-stat-icon.purple,.d3-round-icon.purple{color:#7c3aed;background:#f3ecff}.d3-stat-icon.blue,.d3-round-icon.blue{color:#2563eb;background:#edf4ff}.d3-stat-icon.pink,.d3-round-icon.pink{color:#a855f7;background:#f8edff}.d3-stat-icon.orange{color:#f97316}.d3-stat-copy{display:flex;flex-direction:column;gap:4px}.d3-stat-copy span{font-size:12px;color:#64748b}.d3-stat-copy strong{font-size:21px;line-height:1;font-weight:700}.d3-stat-change{grid-column:2;color:#16a34a;font-size:11px;font-weight:600}.d3-stat-change small{color:#64748b;font-weight:400}.d3-main-grid{display:grid;grid-template-columns:minmax(0,1fr) 288px;gap:12px}.d3-content{display:flex;flex-direction:column;gap:12px}.d3-two-col{display:grid;grid-template-columns:1.15fr 1fr;gap:12px}.d3-panel{padding:15px 16px;min-width:0}.d3-panel-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}.d3-panel-header h2{font-size:14px;margin:0;font-weight:700}.d3-panel-header h2 small{font-weight:500;color:#64748b}.d3-panel-header button,.d3-outline-btn,.d3-activity-btn{border:0;background:transparent;color:#5231d5;font-size:11px;font-weight:600;display:flex;align-items:center;gap:5px}.d3-table{width:100%;border-collapse:collapse;font-size:10.5px}.d3-table th{color:#64748b;font-size:9px;font-weight:600;text-align:left;line-height:1.25;padding:5px 4px 9px;border-bottom:1px solid #edf0f4}.d3-table td{padding:9px 4px;border-bottom:1px solid #edf0f4;white-space:nowrap}.d3-table tr:last-child td{border-bottom:0}.d3-channel-name{display:flex;align-items:center;gap:8px;font-weight:600}.d3-channel-name em{font-size:8px;color:#7c3aed;background:#f1eaff;border-radius:4px;padding:2px 4px;font-style:normal}.d3-meter{display:block;height:3px;background:#e8ecf1;border-radius:5px;margin-top:5px;width:58px}.d3-meter span{display:block;height:100%;border-radius:5px}.d3-outline-btn{border:1px solid #e2e8f0;border-radius:7px;padding:7px 12px;margin:12px auto 0}.d3-mini-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.d3-mini-stats>div{background:#f8fafc;border-radius:7px;padding:12px 8px;text-align:center}.d3-mini-stats span,.d3-mini-stats small{display:block;color:#64748b;font-size:9px}.d3-mini-stats strong{display:block;font-size:18px;margin:5px 0}.d3-mini-stats small{color:#16a34a}.d3-subheading{font-size:10px;margin:18px 0 7px;border-bottom:1px solid #edf0f4;padding-bottom:8px}.d3-campaign-mini th,.d3-campaign-mini td{font-size:9px}.d3-campaign-mini td:not(:first-child),.d3-campaign-mini th:not(:first-child){text-align:center}.d3-rail{display:flex;flex-direction:column;gap:12px}.d3-side-panel{padding-bottom:8px}.d3-reminder,.d3-activity-row{display:flex;align-items:flex-start;gap:9px;padding:9px 0;border-bottom:1px solid #edf0f4}.d3-reminder:last-child,.d3-activity-row:last-child{border-bottom:0}.d3-round-icon{width:32px;height:32px;flex:0 0 32px}.d3-reminder div,.d3-activity-row div{display:flex;flex-direction:column;gap:3px;min-width:0}.d3-reminder b,.d3-activity-row b{font-size:11px}.d3-reminder span:not(.d3-round-icon),.d3-reminder small,.d3-activity-row small{font-size:10px;color:#64748b}.d3-activity-row time{margin-left:auto;color:#64748b;font-size:9px;white-space:nowrap}.d3-activity-btn{margin:11px auto 2px}.d3-journey{display:flex;align-items:center;justify-content:space-between;gap:7px}.d3-journey-step{flex:1;display:grid;grid-template-columns:38px 1fr;column-gap:8px;align-items:center;border:1px solid #e7eaf0;border-radius:10px;padding:10px}.d3-journey-step .d3-round-icon{grid-row:1/3}.d3-journey-step small{font-size:9px;color:#475569}.d3-journey-step strong{font-size:16px}.d3-journey-step em{font-style:normal;font-size:9px;color:#16a34a;grid-column:2}.d3-journey-arrow{color:#94a3b8;flex:none}.d3-performance th{font-size:8.5px}.d3-performance td{font-size:10px}.d3-performance td:first-child{max-width:160px;overflow:hidden;text-overflow:ellipsis}.d3-status{background:#dcfce7;color:#16a34a;padding:3px 8px;border-radius:12px;font-size:9px}.d3-status.paused{background:#fff1dc;color:#ea580c}.d3-insight{margin-top:12px;border:1px solid #e6e0ff;background:linear-gradient(90deg,#f2efff,#faf9ff);border-radius:10px;padding:12px 16px;display:flex;align-items:center;gap:10px;color:#4c4380;font-size:11px}.d3-insight>svg{color:#5b35df}.d3-insight button{margin-left:auto;border:1px solid #d9d0ff;border-radius:7px;background:#fff;color:#5231d5;padding:7px 13px;font-weight:600;font-size:10px;white-space:nowrap}@media(max-width:1200px){.d3-stats{grid-template-columns:repeat(3,1fr)}.d3-main-grid{grid-template-columns:1fr}.d3-rail{display:grid;grid-template-columns:1fr 1fr}.d3-two-col{grid-template-columns:1fr 1fr}}@media(max-width:760px){.d3-page{padding:16px}.d3-welcome{align-items:flex-start;flex-direction:column;gap:14px}.d3-toolbar{width:100%;overflow:auto}.d3-stats,.d3-two-col,.d3-rail{grid-template-columns:1fr}.d3-stats{gap:8px}.d3-stat-card{min-height:94px}.d3-journey{align-items:stretch;flex-direction:column}.d3-journey-arrow{transform:rotate(90deg);align-self:center}.d3-table-wrap{overflow-x:auto}.d3-table{min-width:650px}.d3-insight{align-items:flex-start;flex-wrap:wrap}.d3-insight button{margin-left:30px}}
`;

export default Dashboard3;
