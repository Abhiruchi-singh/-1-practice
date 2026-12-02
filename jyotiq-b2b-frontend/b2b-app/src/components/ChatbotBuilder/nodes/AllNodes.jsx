import React from 'react';
import { Handle, Position } from '@xyflow/react';
import {
  MessageSquare, LayoutList, List, ImageIcon, Sparkles,
  GitBranch, Clock, CreditCard, ShoppingBag, UserCheck,
  AlertCircle, Home,
} from 'lucide-react';
import { NODE_TYPE_META } from '../config/nodeDefaults';

const ICON_MAP = {
  Home, MessageSquare, LayoutList, List, ImageIcon, Sparkles,
  GitBranch, Clock, CreditCard, ShoppingBag, UserCheck, AlertCircle,
};

// ─── Shared BaseNode card ────────────────────────────────────────────────────
const BaseNode = ({ data, children, selected }) => {
  const meta = NODE_TYPE_META[data.node_type] || NODE_TYPE_META.text;
  const Icon = ICON_MAP[meta.icon] || MessageSquare;

  return (
    <div
      className="relative rounded-2xl shadow-md transition-all duration-200 min-w-[220px] max-w-[260px]"
      style={{
        background: '#fff',
        border: `2px solid ${selected ? meta.color : meta.borderColor}`,
        boxShadow: selected
          ? `0 0 0 3px ${meta.color}33, 0 4px 20px rgba(0,0,0,0.10)`
          : '0 2px 12px rgba(0,0,0,0.07)',
      }}
    >
      {/* Top handle */}
      <Handle
        type="target"
        id="in"
        position={Position.Top}
        style={{
          background: meta.color,
          border: '2px solid #fff',
          width: 12,
          height: 12,
          top: -7,
        }}
      />

      {/* Header strip */}
      <div
        className="flex items-center gap-2 px-3 py-2 rounded-t-[14px]"
        style={{ background: meta.bgColor, borderBottom: `1px solid ${meta.borderColor}` }}
      >
        <div
          className="flex items-center justify-center w-6 h-6 rounded-lg"
          style={{ background: meta.color }}
        >
          <Icon size={13} color="#fff" />
        </div>
        <span className="text-[11px] font-700 uppercase tracking-wider" style={{ color: meta.color }}>
          {meta.label}
        </span>
        {(data.is_root || data.is_fallback) && (
          <span
            className="ml-auto text-[9px] font-700 uppercase px-1.5 py-0.5 rounded-full"
            style={{ background: meta.color, color: '#fff' }}
          >
            {data.is_root ? 'ROOT' : 'FALLBACK'}
          </span>
        )}
      </div>

      {/* Node label */}
      <div className="px-3 pt-2 pb-1">
        <p className="text-[13px] font-600 text-slate-800 leading-tight truncate">{data.label}</p>
      </div>

      {/* Content */}
      <div className="px-3 pb-2">{children}</div>

      {/* Trigger keywords pills */}
      {data.trigger_keywords?.length > 0 && (
        <div className="px-3 pb-2 flex flex-wrap gap-1">
          {data.trigger_keywords.slice(0, 3).map((kw) => (
            <span
              key={kw}
              className="text-[10px] px-1.5 py-0.5 rounded-full font-500"
              style={{ background: meta.bgColor, color: meta.color, border: `1px solid ${meta.borderColor}` }}
            >
              {kw}
            </span>
          ))}
          {data.trigger_keywords.length > 3 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 font-500">
              +{data.trigger_keywords.length - 3}
            </span>
          )}
        </div>
      )}

      {/* Bottom handle */}
      <Handle
        type="source"
        id="out"
        position={Position.Bottom}
        style={{
          background: meta.color,
          border: '2px solid #fff',
          width: 12,
          height: 12,
          bottom: -7,
        }}
      />
    </div>
  );
};

// ─── Text Node ───────────────────────────────────────────────────────────────
export const TextNode = ({ data, selected }) => (
  <BaseNode data={{ ...data, node_type: 'text' }} selected={selected}>
    {data.responses?.[0]?.response_config?.body && (
      <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
        {data.responses[0].response_config.body}
      </p>
    )}
  </BaseNode>
);

// ─── Buttons Node ────────────────────────────────────────────────────────────
export const ButtonsNode = ({ data, selected }) => {
  const buttons = data.responses?.find(r => r.response_type === 'interactive_buttons')
    ?.response_config?.buttons || [];
  return (
    <BaseNode data={{ ...data, node_type: 'buttons' }} selected={selected}>
      {data.responses?.find(r => r.response_type === 'text' || r.response_config?.body)?.response_config?.body && (
        <p className="text-[11px] text-slate-500 line-clamp-1 mb-1.5">
          {data.responses.find(r => r.response_config?.body)?.response_config?.body}
        </p>
      )}
      <div className="flex flex-col gap-1">
        {buttons.slice(0, 3).map((btn) => (
          <div
            key={btn.id}
            className="text-[11px] px-2 py-1 rounded-lg text-center font-500"
            style={{ background: '#ecfdf5', color: '#10b981', border: '1px solid #a7f3d0' }}
          >
            {btn.title}
          </div>
        ))}
      </div>
    </BaseNode>
  );
};

// ─── List Node ───────────────────────────────────────────────────────────────
export const ListNode = ({ data, selected }) => {
  const listResp = data.responses?.find(r => r.response_type === 'interactive_list');
  const sections = listResp?.response_config?.sections || [];
  const rowCount = sections.reduce((acc, s) => acc + (s.rows?.length || 0), 0);
  return (
    <BaseNode data={{ ...data, node_type: 'list' }} selected={selected}>
      <p className="text-[11px] text-slate-500 line-clamp-1 mb-1.5">
        {listResp?.response_config?.body || 'List menu'}
      </p>
      <div
        className="text-[11px] px-2 py-1 rounded-lg text-center font-500"
        style={{ background: '#f5f3ff', color: '#8b5cf6', border: '1px solid #ddd6fe' }}
      >
        {listResp?.response_config?.button_text || 'View Options'} ({rowCount} items)
      </div>
    </BaseNode>
  );
};

// ─── Image Node ──────────────────────────────────────────────────────────────
export const ImageNode = ({ data, selected }) => {
  const imageResp = data.responses?.find(r => r.response_type === 'image');
  return (
    <BaseNode data={{ ...data, node_type: 'image' }} selected={selected}>
      <div
        className="rounded-lg h-14 flex items-center justify-center mb-1.5"
        style={{ background: '#fdf2f8', border: '1px dashed #fbcfe8' }}
      >
        <ImageIcon size={20} color="#ec4899" />
      </div>
      {imageResp?.response_config?.caption && (
        <p className="text-[11px] text-slate-500 line-clamp-1">{imageResp.response_config.caption}</p>
      )}
    </BaseNode>
  );
};

// ─── AI Node ─────────────────────────────────────────────────────────────────
export const AINode = ({ data, selected }) => (
  <BaseNode data={{ ...data, node_type: 'ai' }} selected={selected}>
    <div className="flex items-center gap-2 text-[11px] text-amber-600 font-500">
      <Sparkles size={13} />
      AI-powered dynamic response
    </div>
    <p className="text-[10px] text-slate-400 mt-1">Requires AI config</p>
  </BaseNode>
);

// ─── Condition Node ───────────────────────────────────────────────────────────
export const ConditionNode = ({ data, selected }) => (
  <BaseNode data={{ ...data, node_type: 'condition' }} selected={selected}>
    <div className="flex items-center gap-2 text-[11px] text-orange-600 font-500">
      <GitBranch size={13} />
      Branch based on condition
    </div>
    <div className="mt-1.5 flex gap-1">
      <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-50 text-green-600 border border-green-200 font-500">
        ✓ Yes
      </span>
      <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200 font-500">
        ✗ No
      </span>
    </div>
    {/* Extra handle for branching */}
    <Handle
      type="source"
      id="yes"
      position={Position.Bottom}
      style={{ left: '30%', background: '#16a34a', border: '2px solid #fff', width: 11, height: 11, bottom: -7 }}
    />
    <Handle
      type="source"
      id="no"
      position={Position.Bottom}
      style={{ left: '70%', background: '#ef4444', border: '2px solid #fff', width: 11, height: 11, bottom: -7 }}
    />
  </BaseNode>
);

// ─── Delay Node ──────────────────────────────────────────────────────────────
export const DelayNode = ({ data, selected }) => (
  <BaseNode data={{ ...data, node_type: 'delay' }} selected={selected}>
    <div className="flex items-center gap-2 text-[11px] text-cyan-600 font-500">
      <Clock size={13} />
      Wait {data.delay_seconds || 5} seconds
    </div>
  </BaseNode>
);

// ─── Payment Node ─────────────────────────────────────────────────────────────
export const PaymentNode = ({ data, selected }) => {
  const payResp = data.responses?.find(r => r.response_type === 'payment_link');
  return (
    <BaseNode data={{ ...data, node_type: 'payment' }} selected={selected}>
      <p className="text-[11px] text-slate-500 line-clamp-2">
        {payResp?.response_config?.body || 'Payment link message'}
      </p>
      <div className="mt-1.5 flex items-center gap-1 text-[10px] text-green-700 font-500">
        <CreditCard size={11} />
        Variables: {'{{amount}}'}, {'{{payment_link}}'}
      </div>
    </BaseNode>
  );
};

// ─── Catalog Node ─────────────────────────────────────────────────────────────
export const CatalogNode = ({ data, selected }) => (
  <BaseNode data={{ ...data, node_type: 'catalog' }} selected={selected}>
    <div className="flex items-center gap-2 text-[11px] text-indigo-600 font-500">
      <ShoppingBag size={13} />
      WhatsApp Product Catalog
    </div>
    <p className="text-[10px] text-slate-400 mt-1">Requires catalog setup</p>
  </BaseNode>
);

// ─── Human Handover Node ──────────────────────────────────────────────────────
export const HumanHandoverNode = ({ data, selected }) => (
  <BaseNode data={{ ...data, node_type: 'handover' }} selected={selected}>
    <div className="flex items-center gap-2 text-[11px] text-red-600 font-500">
      <UserCheck size={13} />
      Transfer to live agent
    </div>
    <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">
      {data.responses?.[0]?.response_config?.body || 'Connecting you to an agent...'}
    </p>
  </BaseNode>
);

// ─── Fallback Node ────────────────────────────────────────────────────────────
export const FallbackNode = ({ data, selected }) => (
  <BaseNode data={{ ...data, node_type: 'fallback' }} selected={selected}>
    <p className="text-[11px] text-slate-500 line-clamp-2">
      {data.responses?.[0]?.response_config?.body || 'Sorry, I did not understand...'}
    </p>
  </BaseNode>
);

// ─── Root Node ────────────────────────────────────────────────────────────────
export const RootNode = ({ data, selected }) => {
  const welcomeText = data.responses?.find(r => r.response_config?.body)?.response_config?.body || data.responses?.[0]?.response_config?.body;
  
  const buttons = data.responses?.find(r => r.response_type === 'interactive_buttons')
    ?.response_config?.buttons || [];
    
  const listResp = data.responses?.find(r => r.response_type === 'interactive_list');
  const sections = listResp?.response_config?.sections || [];
  const rows = sections.flatMap(s => s.rows || []);

  return (
    <BaseNode data={{ ...data, node_type: 'root' }} selected={selected}>
      {welcomeText && (
        <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed mb-2">
          {welcomeText}
        </p>
      )}
      
      {buttons.length > 0 && (
        <div className="flex flex-col gap-1 mt-1.5 border-t border-slate-100 pt-1.5">
          <p className="text-[9px] font-700 text-slate-400 uppercase tracking-wider mb-0.5">Buttons Menu:</p>
          {buttons.map((btn) => (
            <div
              key={btn.id}
              className="text-[10px] px-2 py-1 rounded-lg text-center font-600 border"
              style={{ background: '#eff6ff', color: '#1d4ed8', borderColor: '#bfdbfe' }}
            >
              {btn.title || btn.text || 'Unnamed Button'}
            </div>
          ))}
        </div>
      )}
      
      {rows.length > 0 && (
        <div className="flex flex-col gap-1 mt-1.5 border-t border-slate-100 pt-1.5">
          <p className="text-[9px] font-700 text-slate-400 uppercase tracking-wider mb-0.5">List Options ({rows.length}):</p>
          {rows.slice(0, 3).map((row) => (
            <div
              key={row.id}
              className="text-[10px] px-2 py-1 rounded-lg text-center font-600 border truncate"
              style={{ background: '#eff6ff', color: '#1d4ed8', borderColor: '#bfdbfe' }}
            >
              {row.title || 'Unnamed Item'}
            </div>
          ))}
          {rows.length > 3 && (
            <div className="text-[9px] text-slate-400 font-500 text-center mt-0.5">
              +{rows.length - 3} more options
            </div>
          )}
        </div>
      )}
    </BaseNode>
  );
};
