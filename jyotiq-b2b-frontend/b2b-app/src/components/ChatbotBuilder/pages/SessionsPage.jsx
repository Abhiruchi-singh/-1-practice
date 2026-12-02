import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Search, MessageSquare, Clock, CheckCircle,
  XCircle, GitBranch, BarChart3, ChevronRight, Phone,
  Loader2,
} from 'lucide-react';
import * as chatbotService from '../../../services/chatbotService';

// Format relative time
const relativeTime = (dateStr) => {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

// Contact avatar color
const avatarColor = (name) => {
  if (!name) return '#3b82f6';
  const colors = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#06b6d4'];
  return colors[name.charCodeAt(0) % colors.length];
};

// ─── Session list item ────────────────────────────────────────────────────────
const SessionItem = ({ session, selected, onClick }) => (
  <div
    onClick={() => onClick(session)}
    className={`flex items-center gap-3 px-4 py-3.5 cursor-pointer transition-all border-b border-slate-100 ${
      selected ? 'bg-blue-50 border-l-2 border-l-blue-500' : 'hover:bg-slate-50'
    }`}
  >
    {/* Avatar */}
    <div
      className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-white font-700 text-[14px]"
      style={{ background: avatarColor(session.contact_name) }}
    >
      {session.contact_name ? session.contact_name[0].toUpperCase() : 'C'}
    </div>

    <div className="flex-1 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <span className="typo-body font-700 text-slate-800 truncate">{session.contact_name || 'Customer'}</span>
        <span className="typo-caption text-slate-400 flex-shrink-0">{relativeTime(session.last_message_at)}</span>
      </div>
      <div className="flex items-center justify-between gap-2 mt-0.5">
        <span className="typo-body-sm text-slate-400 truncate">{session.current_node_label || 'Flow start'}</span>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <span
            className={`flex items-center gap-0.5 typo-caption font-700 uppercase px-1.5 py-0.5 rounded-full ${
              session.is_active === 1
                ? 'bg-emerald-50 text-emerald-600'
                : 'bg-slate-100 text-slate-400'
            }`}
          >
            {session.is_active === 1 ? <CheckCircle size={8} /> : <XCircle size={8} />}
            {session.is_active === 1 ? 'Active' : 'Done'}
          </span>
          <span className="typo-caption text-slate-400 bg-slate-100 rounded-full px-1.5 py-0.5">
            {session.message_count || 0} msg
          </span>
        </div>
      </div>
    </div>
  </div>
);

// ─── WA Bubble ────────────────────────────────────────────────────────────────
const WaBubble = ({ msg }) => {
  const isIn = msg.direction === 'inbound';
  
  // Safely extract message content
  let content = { body: '' };
  try {
    content = typeof msg.message_content === 'string'
      ? JSON.parse(msg.message_content)
      : msg.message_content || { body: '' };
  } catch (e) {
    content = { body: String(msg.message_content) };
  }

  return (
    <div className={`flex ${isIn ? 'justify-start' : 'justify-end'} mb-3`}>
      <div className="max-w-[75%] space-y-1">
        {/* Message type badge */}
        {msg.message_type && msg.message_type !== 'text' && (
          <div className={`flex ${isIn ? 'justify-start' : 'justify-end'}`}>
            <span className="typo-caption text-slate-400 px-2 py-0.5 bg-slate-100 rounded-full uppercase tracking-wider">
              {msg.message_type.replace('_', ' ')}
            </span>
          </div>
        )}

        <div
          className="rounded-2xl px-3.5 py-2.5 shadow-sm"
          style={{
            background: isIn ? '#fff' : '#075E54',
            borderTopLeftRadius: isIn ? 4 : 16,
            borderTopRightRadius: isIn ? 16 : 4,
          }}
        >
          {/* Text body */}
          {content.body && (
            <p
              className="text-[13px] leading-relaxed whitespace-pre-wrap font-500"
              style={{ color: isIn ? '#111b21' : '#e7ffdb' }}
              dangerouslySetInnerHTML={{
                __html: content.body
                  .replace(/\*(.+?)\*/g, '<strong>$1</strong>')
                  .replace(/\n/g, '<br/>'),
              }}
            />
          )}

          {/* Buttons */}
          {content.buttons?.length > 0 && (
            <div className="mt-2 space-y-1.5">
              {content.buttons.map((btn, index) => (
                <div
                  key={btn.id || index}
                  className="text-center text-[12px] font-600 py-1.5 px-3 rounded-xl border"
                  style={{ color: '#00a884', background: '#f0f9f7', borderColor: '#b2dfdb' }}
                >
                  {btn.title || btn.text}
                </div>
              ))}
            </div>
          )}

          {/* List button */}
          {content.button_text && (
            <div
              className="mt-2 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl border text-[12px] font-600"
              style={{ color: '#00a884', background: '#f0f9f7', borderColor: '#b2dfdb' }}
            >
              {content.button_text} <ChevronRight size={11} />
            </div>
          )}

          {/* Timestamp */}
          <p
            className="text-[10px] mt-1.5 text-right font-500"
            style={{ color: isIn ? '#8696a0' : '#b2dfdb' }}
          >
            {new Date(msg.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            {!isIn && <span className="ml-1">✓✓</span>}
          </p>
        </div>

        {/* Button ID chip for inbound interactive */}
        {content.button_id && (
          <div className="flex justify-start">
            <span className="typo-caption text-blue-500 font-500 flex items-center gap-1">
              <ChevronRight size={9} />
              Triggered: {content.button_id}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Chat Panel ───────────────────────────────────────────────────────────────
const ChatPanel = ({ session, messages, loadingMessages }) => {
  if (!session) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#f8fafc]">
        <div className="text-center">
          <div className="w-16 h-16 rounded-3xl bg-slate-100 flex items-center justify-center mx-auto mb-3">
            <MessageSquare size={28} className="text-slate-400" />
          </div>
          <p className="typo-h3 text-slate-500">Select a session</p>
          <p className="typo-body-sm text-slate-400 mt-1">Click a session on the left to view messages</p>
        </div>
      </div>
    );
  }

  if (loadingMessages) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#efeae2]">
        <div className="text-center space-y-2">
          <Loader2 size={32} className="text-emerald-600 animate-spin mx-auto" />
          <p className="text-[13px] font-600 text-slate-500">Loading conversation replay...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0">
      {/* Chat header */}
      <div className="flex items-center gap-3 px-5 py-3.5 bg-white border-b border-slate-200 flex-shrink-0">
        <div
          className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-white font-700 text-[13px]"
          style={{ background: avatarColor(session.contact_name) }}
        >
          {session.contact_name ? session.contact_name[0].toUpperCase() : 'C'}
        </div>
        <div className="flex-1">
          <p className="typo-body font-700 text-slate-800">{session.contact_name || 'Customer'}</p>
          <p className="typo-caption text-slate-400 flex items-center gap-1.5">
            <Phone size={9} />
            +{session.contact_wa_id || ''}
            <span className="text-slate-300">·</span>
            Current: <span className="text-blue-500 font-600">{session.current_node_label || 'Flow start'}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`typo-label uppercase px-2 py-0.5 rounded-full flex items-center gap-1 ${session.is_active === 1 ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 'bg-slate-100 text-slate-400'}`}>
            {session.is_active === 1 ? <CheckCircle size={9} /> : <XCircle size={9} />}
            {session.is_active === 1 ? 'Active' : 'Ended'}
          </span>
          <span className="typo-caption text-slate-400 bg-slate-100 rounded-full px-2 py-0.5">
            {messages.length} messages
          </span>
        </div>
      </div>

      {/* Messages */}
      <div
        className="flex-1 overflow-y-auto custom-scrollbar px-5 py-4 min-h-0"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23128C7E' fill-opacity='0.04'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          backgroundColor: '#efeae2',
        }}
      >
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <p className="text-[13px] font-600 text-slate-400 bg-white/80 rounded-xl px-4 py-2 border shadow-sm">No messages exchanged yet.</p>
          </div>
        ) : (
          messages.map((msg, index) => <WaBubble key={msg.id || index} msg={msg} />)
        )}
      </div>

      {/* Footer note */}
      <div className="px-5 py-2.5 bg-white border-t border-slate-100 flex-shrink-0">
        <p className="typo-caption text-slate-400 text-center">
          📖 Read-only WhatsApp Session Replay
        </p>
      </div>
    </div>
  );
};

// ─── Main Sessions Page ────────────────────────────────────────────────────────
const SessionsPage = () => {
  const { flowId } = useParams();
  const navigate = useNavigate();

  const [flow, setFlow] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [messages, setMessages] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [search, setSearch] = useState('');
  const [filterActive, setFilterActive] = useState('all');
  const [selectedSession, setSelectedSession] = useState(null);

  // Load flow name and sessions on mount
  useEffect(() => {
    const initPage = async () => {
      try {
        setLoading(true);
        
        // Fetch matching flow details
        const flowRes = await chatbotService.getFlows();
        if (flowRes.responseCode === '00') {
          const currentFlow = flowRes.data?.find(f => String(f.id) === String(flowId));
          setFlow(currentFlow || { flow_name: 'Chatbot' });
        }

        // Fetch live sessions
        const res = await chatbotService.getSessions({ flow_id: parseInt(flowId) });
        if (res.responseCode === '00') {
          setSessions(res.data || []);
        }
      } catch (err) {
        console.error('Error fetching sessions:', err);
      } finally {
        setLoading(false);
      }
    };
    initPage();
  }, [flowId]);

  // Load selected session's live messages
  useEffect(() => {
    if (!selectedSession) {
      setMessages([]);
      return;
    }

    const fetchMessages = async () => {
      try {
        setLoadingMessages(true);
        const res = await chatbotService.getSessionMessages(selectedSession.id);
        if (res.responseCode === '00') {
          setMessages(res.data || []);
        }
      } catch (err) {
        console.error('Error fetching session messages:', err);
      } finally {
        setLoadingMessages(false);
      }
    };
    fetchMessages();
  }, [selectedSession]);

  const filtered = sessions.filter(s => {
    const contactName = s.contact_name || '';
    const contactWaId = s.contact_wa_id || '';
    const matchSearch = contactName.toLowerCase().includes(search.toLowerCase())
      || contactWaId.includes(search);
    const matchFilter = filterActive === 'all'
      || (filterActive === 'active' ? s.is_active === 1 : s.is_active !== 1);
    return matchSearch && matchFilter;
  });

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-slate-50">
        <div className="text-center space-y-3">
          <Loader2 size={36} className="text-blue-600 animate-spin mx-auto" />
          <p className="text-[13px] font-600 text-slate-500">Loading conversation logs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden bg-white">
      {/* Page header */}
      <div className="flex items-center gap-4 px-6 py-4 bg-white border-b border-slate-200 flex-shrink-0 animate-fade-in">
        <button
          onClick={() => navigate('/dashboard/chatbot/flows')}
          className="flex items-center gap-1.5 text-slate-500 hover:text-slate-700 text-[12px] font-600 transition-colors"
        >
          <ArrowLeft size={15} /> Flows
        </button>
        <div className="w-px h-5 bg-slate-200" />
        <div>
          <h1 className="typo-h2 text-slate-900">Chat Sessions</h1>
          <p className="typo-body-sm text-slate-400">{flow?.flow_name}</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => navigate(`/dashboard/chatbot/builder/${flowId}`)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-[12px] font-600 text-slate-600 hover:bg-slate-50 transition-colors shadow-sm"
          >
            <GitBranch size={13} /> Builder
          </button>
          <button
            onClick={() => navigate(`/dashboard/chatbot/analytics/${flowId}`)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-[12px] font-600 text-slate-600 hover:bg-slate-50 transition-colors shadow-sm"
          >
            <BarChart3 size={13} /> Analytics
          </button>
        </div>
      </div>

      {/* Body: sessions list + chat panel */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Sessions list */}
        <aside className="flex flex-col border-r border-slate-200 bg-white flex-shrink-0" style={{ width: 300 }}>
          {/* Search + filter */}
          <div className="px-3 py-3 border-b border-slate-100 space-y-2">
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-2 text-[12px] bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-400 transition-colors"
                placeholder="Search contacts..."
              />
            </div>
            <div className="flex bg-slate-100 rounded-xl overflow-hidden p-0.5">
              {['all', 'active', 'ended'].map(f => (
                <button
                  key={f}
                  onClick={() => setFilterActive(f)}
                  className={`flex-1 py-1 text-[11px] font-600 capitalize rounded-lg transition-colors ${
                    filterActive === f ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Session count */}
          <div className="px-4 py-2 border-b border-slate-100">
            <p className="typo-caption text-slate-400">{filtered.length} sessions</p>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            {filtered.length === 0 ? (
              <div className="p-6 text-center">
                <p className="typo-body text-slate-400">No sessions found</p>
              </div>
            ) : (
              filtered.map(s => (
                <SessionItem
                  key={s.id}
                  session={s}
                  selected={selectedSession?.id === s.id}
                  onClick={setSelectedSession}
                />
              ))
            )}
          </div>
        </aside>

        {/* Chat panel */}
        <ChatPanel session={selectedSession} messages={messages} loadingMessages={loadingMessages} />
      </div>
    </div>
  );
};

export default SessionsPage;
