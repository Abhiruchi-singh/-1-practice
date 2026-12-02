import React from 'react';
import {
  MessageSquare, LayoutList, List, ImageIcon, Sparkles,
  GitBranch, Clock, CreditCard, ShoppingBag, UserCheck,
  AlertCircle, Home, GripVertical,
} from 'lucide-react';
import { NODE_TYPE_META, PALETTE_GROUPS } from '../config/nodeDefaults';

const ICON_MAP = {
  Home, MessageSquare, LayoutList, List, ImageIcon, Sparkles,
  GitBranch, Clock, CreditCard, ShoppingBag, UserCheck, AlertCircle,
};

const PaletteItem = ({ type }) => {
  const meta = NODE_TYPE_META[type];
  const Icon = ICON_MAP[meta.icon] || MessageSquare;

  const onDragStart = (e) => {
    e.dataTransfer.setData('application/chatbot-node-type', type);
    e.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div
      draggable
      onDragStart={onDragStart}
      className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-grab active:cursor-grabbing transition-all duration-150 group select-none"
      style={{
        background: '#fff',
        border: `1.5px solid ${meta.borderColor}`,
      }}
      onMouseEnter={e => {
        e.currentTarget.style.background = meta.bgColor;
        e.currentTarget.style.borderColor = meta.color;
        e.currentTarget.style.boxShadow = `0 2px 10px ${meta.color}22`;
      }}
      onMouseLeave={e => {
        e.currentTarget.style.background = '#fff';
        e.currentTarget.style.borderColor = meta.borderColor;
        e.currentTarget.style.boxShadow = 'none';
      }}
      title={meta.description}
    >
      <div
        className="flex items-center justify-center w-7 h-7 rounded-lg flex-shrink-0"
        style={{ background: meta.bgColor }}
      >
        <Icon size={14} style={{ color: meta.color }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[12px] font-600 text-slate-700 leading-none">{meta.label}</p>
        <p className="text-[10px] text-slate-400 mt-0.5 leading-none truncate">{meta.description}</p>
      </div>
      <GripVertical size={12} className="text-slate-300 group-hover:text-slate-400 flex-shrink-0" />
    </div>
  );
};

const NodePalette = () => {
  return (
    <aside className="h-full flex flex-col bg-white border-r border-slate-100 select-none" style={{ width: 220 }}>
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-slate-100">
        <h3 className="text-[12px] font-700 text-slate-800 uppercase tracking-wider">Node Library</h3>
        <p className="text-[10px] text-slate-400 mt-0.5">Drag nodes onto the canvas</p>
      </div>

      {/* Groups */}
      <div className="flex-1 overflow-y-auto py-3 px-3 space-y-4 custom-scrollbar">
        {PALETTE_GROUPS.map(({ group, items }) => (
          <div key={group}>
            <p className="text-[9px] font-700 uppercase tracking-widest text-slate-400 mb-2 px-1">
              {group}
            </p>
            <div className="space-y-1.5">
              {items.map((type) => (
                <PaletteItem key={type} type={type} />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Footer tip */}
      <div className="px-3 py-3 border-t border-slate-100">
        <div className="rounded-xl bg-blue-50 border border-blue-100 px-3 py-2.5">
          <p className="text-[10px] text-blue-600 font-500 leading-relaxed">
            💡 Drag any node to the canvas to add it to your flow
          </p>
        </div>
      </div>
    </aside>
  );
};

export default NodePalette;
