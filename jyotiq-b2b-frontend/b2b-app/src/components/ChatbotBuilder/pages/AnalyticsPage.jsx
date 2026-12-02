import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, TrendingUp, Users, Activity, Eye, BarChart3,
  CheckCircle, AlertCircle, GitBranch, Loader2,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from 'recharts';
import * as chatbotService from '../../../services/chatbotService';

const COLORS = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#06b6d4'];

const StatCard = ({ label, value, icon: Icon, color, sub }) => (
  <div className="ds-card p-5 flex items-center gap-4">
    <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0" style={{ background: `${color}15` }}>
      <Icon size={22} style={{ color }} />
    </div>
    <div>
      <p className="typo-body text-slate-500">{label}</p>
      <p className="typo-stat text-slate-900">{value}</p>
      {sub && <p className="typo-caption text-slate-400 mt-0.5">{sub}</p>}
    </div>
  </div>
);

const CustomTooltip = ({ active, payload }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl shadow-lg px-3 py-2">
        <p className="text-[12px] font-700 text-slate-700">{payload[0]?.payload.label || 'Node'}</p>
        <p className="text-[11px] text-blue-600 font-600">Total Reached: {payload[0]?.value}</p>
      </div>
    );
  }
  return null;
};

const AnalyticsPage = () => {
  const { flowId } = useParams();
  const navigate = useNavigate();

  const [flow, setFlow] = useState(null);
  const [analytics, setAnalytics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        setError(null);

        // Fetch flow details to show name
        const flowsRes = await chatbotService.getFlows();
        if (flowsRes.responseCode === '00') {
          const currentFlow = flowsRes.data?.find(f => String(f.id) === String(flowId));
          setFlow(currentFlow || { flow_name: 'Chatbot' });
        }

        // Fetch analytics
        const res = await chatbotService.getFlowAnalytics(flowId);
        if (res.responseCode === '00') {
          setAnalytics(res.data || []);
        } else {
          setError(res.responseMessage || 'Failed to fetch analytics.');
        }
      } catch (err) {
        console.error('Error fetching analytics:', err);
        setError('Network error connecting to chatbot analytics.');
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, [flowId]);

  const totalReach = analytics.reduce((a, n) => a + (n.total_sessions_reached || 0), 0);
  const todayTotal = analytics.reduce((a, n) => a + (n.today_count || 0), 0);
  const weekTotal = analytics.reduce((a, n) => a + (n.last_7_days || 0), 0);
  
  const rootNode = analytics.find(n => n.is_root === 1 || n.is_root === true);
  const lastNode = analytics.length > 1 ? analytics[analytics.length - 1] : null;
  
  const dropOffRate = rootNode && rootNode.total_sessions_reached > 0 && lastNode
    ? Math.round((1 - (lastNode.total_sessions_reached || 0) / rootNode.total_sessions_reached) * 100)
    : 0;

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-slate-50">
        <div className="text-center space-y-3">
          <Loader2 size={36} className="text-blue-600 animate-spin mx-auto" />
          <p className="text-[13px] font-600 text-slate-500">Loading flow metrics and charts...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden bg-slate-50">
      {/* Header */}
      <div className="flex items-center gap-4 px-6 py-5 bg-white border-b border-slate-200 flex-shrink-0">
        <button
          onClick={() => navigate('/dashboard/chatbot/flows')}
          className="flex items-center gap-1.5 text-slate-500 hover:text-slate-700 text-[12px] font-600 transition-colors"
        >
          <ArrowLeft size={15} /> Flows
        </button>
        <div className="w-px h-5 bg-slate-200" />
        <div>
          <h1 className="typo-h2 text-slate-900">Flow Analytics</h1>
          <p className="typo-body-sm text-slate-400">{flow?.flow_name}</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => navigate(`/dashboard/chatbot/builder/${flowId}`)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-[12px] font-600 text-slate-600 hover:bg-slate-50 transition-colors shadow-sm"
          >
            <GitBranch size={13} /> Open Builder
          </button>
          <button
            onClick={() => navigate(`/dashboard/chatbot/sessions/${flowId}`)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-[12px] font-600 text-slate-600 hover:bg-slate-50 transition-colors shadow-sm"
          >
            <Users size={13} /> Sessions
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar px-6 py-5 space-y-6">
        {error && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-4 text-[13px] flex items-center gap-3">
            <AlertCircle size={18} className="text-amber-600 flex-shrink-0" />
            <p className="font-600">{error} Showing partial or empty stats.</p>
          </div>
        )}

        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Reached" value={totalReach} icon={Users} color="#3b82f6" sub="all time" />
          <StatCard label="Today" value={todayTotal} icon={TrendingUp} color="#10b981" sub="sessions" />
          <StatCard label="Last 7 Days" value={weekTotal} icon={Activity} color="#8b5cf6" sub="sessions" />
          <StatCard label="Drop-off Rate" value={`${dropOffRate}%`} icon={Eye} color="#f59e0b" sub="node exit rate" />
        </div>

        {/* Bar chart */}
        <div className="ds-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="typo-h3 text-slate-800">Node Reach Overview</h2>
              <p className="typo-body-sm text-slate-400 mt-0.5">Total sessions that reached each node</p>
            </div>
            <span className="text-[10px] font-600 text-blue-600 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full uppercase tracking-wider">
              All Time
            </span>
          </div>
          {analytics.length === 0 ? (
            <div className="h-[240px] flex items-center justify-center border border-dashed rounded-2xl bg-slate-50">
              <p className="text-[13px] font-600 text-slate-400">No analytical data available for this flow yet.</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={analytics} margin={{ top: 0, right: 0, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f1f5f9', radius: 8 }} />
                <Bar dataKey="total_sessions_reached" radius={[8, 8, 0, 0]} maxBarSize={60}>
                  {analytics.map((entry, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Node stats table */}
        <div className="ds-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="typo-h3 text-slate-800">Node Performance</h2>
            <span className="typo-caption text-slate-400">Showing {analytics.length} nodes</span>
          </div>
          <div className="overflow-x-auto">
            {analytics.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-[13px] font-600 text-slate-400">No nodes configured or reached in this chatbot yet.</p>
              </div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-100">
                    {['Node', 'Type', 'Total Reached', 'Today', 'Last 7 Days', 'Trend'].map(h => (
                      <th key={h} className="px-5 py-3 text-left typo-label text-slate-400 uppercase tracking-wider font-700">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {analytics.map((node, idx) => (
                    <tr key={node.node_id || idx} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-2 h-2 rounded-full flex-shrink-0"
                            style={{ background: COLORS[idx % COLORS.length] }}
                          />
                          <span className="typo-body font-600 text-slate-700">{node.label || 'Unnamed Node'}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="flex items-center gap-1">
                          {node.is_root ? (
                            <span className="typo-label px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-200 uppercase">Root</span>
                          ) : node.is_fallback ? (
                            <span className="typo-label px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200 uppercase">Fallback</span>
                          ) : (
                            <span className="typo-label px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 uppercase">{node.node_key ? node.node_key.replace(/_/g, ' ') : 'text'}</span>
                          )}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="typo-body font-700 text-slate-800">{node.total_sessions_reached || 0}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="typo-body text-emerald-600 font-600">+{node.today_count || 0}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="typo-body text-indigo-600 font-600">+{node.last_7_days || 0}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1">
                          {(node.today_count || 0) > 0 ? (
                            <CheckCircle size={13} className="text-emerald-500" />
                          ) : (
                            <AlertCircle size={13} className="text-slate-300" />
                          )}
                          <div
                            className="h-1.5 rounded-full animate-pulse-subtle"
                            style={{
                              width: `${Math.max(8, ((node.total_sessions_reached || 0) / ((rootNode?.total_sessions_reached) || 1)) * 80)}px`,
                              background: COLORS[idx % COLORS.length],
                            }}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;
