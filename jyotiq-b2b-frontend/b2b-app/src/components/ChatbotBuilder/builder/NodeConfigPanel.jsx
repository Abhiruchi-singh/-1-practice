import React, { useState } from 'react';
import {
  X, Plus, Trash2, ChevronDown, ChevronUp, Tag, Hash,
  MessageSquare, LayoutList, List, ImageIcon, CreditCard, AlertCircle,
} from 'lucide-react';
import { NODE_TYPE_META } from '../config/nodeDefaults';

// ─── Response Type Form Components ──────────────────────────────────────────

const TextResponseForm = ({ config, onChange }) => (
  <div>
    <label className="text-[11px] font-600 text-slate-600 block mb-1">Message Body</label>
    <textarea
      value={config.body || ''}
      onChange={e => onChange({ ...config, body: e.target.value })}
      rows={4}
      className="w-full text-[12px] text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 resize-none focus:outline-none focus:border-blue-400 focus:bg-white transition-colors"
      placeholder="Enter message text... Use {{contact_name}}, {{wa_id}}"
    />
    <p className="text-[10px] text-slate-400 mt-1">Variables: {'{{contact_name}}'} · {'{{wa_id}}'} · {'{{business_name}}'}</p>
  </div>
);

const ButtonsResponseForm = ({ config, onChange }) => {
  const buttons = config.buttons || [];
  const addButton = () => {
    if (buttons.length >= 3) return;
    onChange({ ...config, buttons: [...buttons, { id: `btn-${Date.now()}`, title: '' }] });
  };
  const updateButton = (idx, field, val) => {
    const updated = buttons.map((b, i) => i === idx ? { ...b, [field]: val } : b);
    onChange({ ...config, buttons: updated });
  };
  const removeButton = (idx) => {
    onChange({ ...config, buttons: buttons.filter((_, i) => i !== idx) });
  };

  return (
    <div className="space-y-3">
      <div>
        <label className="text-[11px] font-600 text-slate-600 block mb-1">Header (optional)</label>
        <input
          value={config.header || ''}
          onChange={e => onChange({ ...config, header: e.target.value })}
          className="w-full text-[12px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-400 focus:bg-white transition-colors"
          placeholder="Header text"
        />
      </div>
      <div>
        <label className="text-[11px] font-600 text-slate-600 block mb-1">Body</label>
        <textarea
          value={config.body || ''}
          onChange={e => onChange({ ...config, body: e.target.value })}
          rows={3}
          className="w-full text-[12px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 resize-none focus:outline-none focus:border-blue-400 focus:bg-white transition-colors"
          placeholder="Message body"
        />
      </div>
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-[11px] font-600 text-slate-600">Buttons ({buttons.length}/3)</label>
          {buttons.length < 3 && (
            <button onClick={addButton} className="flex items-center gap-1 text-[11px] text-blue-600 hover:text-blue-700 font-600">
              <Plus size={11} /> Add
            </button>
          )}
        </div>
        <div className="space-y-1.5">
          {buttons.map((btn, idx) => (
            <div key={`btn-item-${idx}`} className="space-y-1.5 bg-slate-50 border border-slate-200 rounded-xl p-2.5 mb-2">
              <div className="flex gap-2 items-center">
                <span className="text-[10px] text-slate-400 font-600 w-10 flex-shrink-0">Btn ID</span>
                <input
                  value={btn.id}
                  onChange={e => updateButton(idx, 'id', e.target.value)}
                  className="flex-1 min-w-0 text-[11px] bg-white border border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:border-blue-400"
                  placeholder="e.g. btn_yes"
                />
                <button onClick={() => removeButton(idx)} className="text-red-400 hover:text-red-600 flex-shrink-0 ml-1">
                  <Trash2 size={12} />
                </button>
              </div>
              <div className="flex gap-2 items-center">
                <span className="text-[10px] text-slate-400 font-600 w-10 flex-shrink-0">Title</span>
                <input
                  value={btn.title}
                  onChange={e => updateButton(idx, 'title', e.target.value)}
                  className="flex-1 min-w-0 text-[11px] bg-white border border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:border-blue-400"
                  placeholder="Button title"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div>
        <label className="text-[11px] font-600 text-slate-600 block mb-1">Footer (optional)</label>
        <input
          value={config.footer || ''}
          onChange={e => onChange({ ...config, footer: e.target.value })}
          className="w-full text-[12px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-400 focus:bg-white transition-colors"
          placeholder="Footer text"
        />
      </div>
    </div>
  );
};

const ListResponseForm = ({ config, onChange }) => {
  const sections = config.sections || [];
  const addSection = () => {
    onChange({ ...config, sections: [...sections, { title: 'Section', rows: [{ id: `row-${Date.now()}`, title: '', description: '' }] }] });
  };
  const addRow = (sIdx) => {
    const updated = sections.map((s, i) =>
      i === sIdx ? { ...s, rows: [...s.rows, { id: `row-${Date.now()}`, title: '', description: '' }] } : s
    );
    onChange({ ...config, sections: updated });
  };
  const updateRow = (sIdx, rIdx, field, val) => {
    const updated = sections.map((s, i) =>
      i === sIdx ? { ...s, rows: s.rows.map((r, j) => j === rIdx ? { ...r, [field]: val } : r) } : s
    );
    onChange({ ...config, sections: updated });
  };

  return (
    <div className="space-y-3">
      <div>
        <label className="text-[11px] font-600 text-slate-600 block mb-1">Body</label>
        <textarea
          value={config.body || ''}
          onChange={e => onChange({ ...config, body: e.target.value })}
          rows={2}
          className="w-full text-[12px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 resize-none focus:outline-none focus:border-blue-400 focus:bg-white transition-colors"
          placeholder="List description"
        />
      </div>
      <div>
        <label className="text-[11px] font-600 text-slate-600 block mb-1">Button Text</label>
        <input
          value={config.button_text || ''}
          onChange={e => onChange({ ...config, button_text: e.target.value })}
          className="w-full text-[12px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-400 focus:bg-white transition-colors"
          placeholder="View Options"
        />
      </div>
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-[11px] font-600 text-slate-600">Sections</label>
          <button onClick={addSection} className="flex items-center gap-1 text-[11px] text-blue-600 hover:text-blue-700 font-600">
            <Plus size={11} /> Section
          </button>
        </div>
        {sections.map((section, sIdx) => (
          <div key={sIdx} className="border border-slate-200 rounded-xl p-2.5 mb-2">
            <input
              value={section.title}
              onChange={e => {
                const updated = sections.map((s, i) => i === sIdx ? { ...s, title: e.target.value } : s);
                onChange({ ...config, sections: updated });
              }}
              className="w-full text-[11px] font-600 bg-transparent border-b border-slate-200 pb-1 mb-2 focus:outline-none focus:border-blue-400"
              placeholder="Section title"
            />
            {section.rows.map((row, rIdx) => (
              <div key={`row-item-${sIdx}-${rIdx}`} className="flex gap-1.5 mb-1">
                <input
                  value={row.title}
                  onChange={e => {
                    const newTitle = e.target.value;
                    const newId = newTitle.trim().replace(/\s+/g, '_').toLowerCase().replace(/[^a-z0-9_]/g, '');
                    
                    const updated = sections.map((s, i) =>
                      i === sIdx ? {
                        ...s,
                        rows: s.rows.map((r, j) =>
                          j === rIdx ? { ...r, title: newTitle, id: newId || r.id } : r
                        )
                      } : s
                    );
                    onChange({ ...config, sections: updated });
                  }}
                  className="flex-1 min-w-0 text-[11px] bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:border-blue-400"
                  placeholder="Row title"
                />
                <input
                  value={row.description}
                  onChange={e => updateRow(sIdx, rIdx, 'description', e.target.value)}
                  className="flex-1 min-w-0 text-[11px] bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:border-blue-400"
                  placeholder="Description"
                />
              </div>
            ))}
            <button onClick={() => addRow(sIdx)} className="text-[10px] text-blue-500 hover:text-blue-700 mt-1 font-600">
              + Add row
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

const ImageResponseForm = ({ config, onChange }) => (
  <div className="space-y-2">
    <div>
      <label className="text-[11px] font-600 text-slate-600 block mb-1">Image URL</label>
      <input
        value={config.image_url || ''}
        onChange={e => onChange({ ...config, image_url: e.target.value })}
        className="w-full text-[12px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-400 focus:bg-white transition-colors"
        placeholder="https://example.com/image.jpg"
      />
    </div>
    <div>
      <label className="text-[11px] font-600 text-slate-600 block mb-1">Caption</label>
      <textarea
        value={config.caption || ''}
        onChange={e => onChange({ ...config, caption: e.target.value })}
        rows={2}
        className="w-full text-[12px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 resize-none focus:outline-none focus:border-blue-400 focus:bg-white transition-colors"
        placeholder="Optional image caption"
      />
    </div>
  </div>
);

const PaymentResponseForm = ({ config, onChange }) => (
  <div>
    <label className="text-[11px] font-600 text-slate-600 block mb-1">Payment Message</label>
    <textarea
      value={config.body || ''}
      onChange={e => onChange({ ...config, body: e.target.value })}
      rows={4}
      className="w-full text-[12px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 resize-none focus:outline-none focus:border-blue-400 focus:bg-white transition-colors"
      placeholder="Dear {{contact_name}}, pay via: {{payment_link}}"
    />
    <p className="text-[10px] text-slate-400 mt-1">Variables: {'{{amount}}'} · {'{{payment_link}}'} · {'{{contact_name}}'}</p>
  </div>
);

const RESPONSE_TYPE_OPTIONS = [
  { value: 'text', label: 'Text' },
  { value: 'interactive_buttons', label: 'Buttons' },
  { value: 'interactive_list', label: 'List' },
  { value: 'image', label: 'Image' },
  { value: 'payment_link', label: 'Payment Link' },
];

const ResponseEditor = ({ response, onChange, onDelete }) => {
  const [expanded, setExpanded] = useState(true);

  const getIconForType = (type) => {
    switch (type) {
      case 'text': return <MessageSquare size={13} className="text-blue-500" />;
      case 'interactive_buttons': return <LayoutList size={13} className="text-indigo-500" />;
      case 'interactive_list': return <List size={13} className="text-emerald-500" />;
      case 'image': return <ImageIcon size={13} className="text-amber-500" />;
      case 'payment_link': return <CreditCard size={13} className="text-violet-500" />;
      default: return <MessageSquare size={13} className="text-slate-500" />;
    }
  };

  const renderForm = () => {
    switch (response.response_type) {
      case 'text': return <TextResponseForm config={response.response_config} onChange={c => onChange({ ...response, response_config: c })} />;
      case 'interactive_buttons': return <ButtonsResponseForm config={response.response_config} onChange={c => onChange({ ...response, response_config: c })} />;
      case 'interactive_list': return <ListResponseForm config={response.response_config} onChange={c => onChange({ ...response, response_config: c })} />;
      case 'image': return <ImageResponseForm config={response.response_config} onChange={c => onChange({ ...response, response_config: c })} />;
      case 'payment_link': return <PaymentResponseForm config={response.response_config} onChange={c => onChange({ ...response, response_config: c })} />;
      default: return <p className="text-[11px] text-slate-400">No config needed</p>;
    }
  };

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm transition-all hover:border-slate-300">
      <div className="flex items-center justify-between px-3 py-2 bg-slate-50 border-b border-slate-200 gap-2">
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <div className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center flex-shrink-0">
            {getIconForType(response.response_type)}
          </div>
          
          <div className="relative flex-1 max-w-[160px]">
            <select
              value={response.response_type}
              onChange={e => onChange({ ...response, response_type: e.target.value, response_config: {} })}
              className="w-full text-[11px] font-700 text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none cursor-pointer transition-all appearance-none pr-7 shadow-sm focus:border-blue-400"
            >
              {RESPONSE_TYPE_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-2 flex items-center pointer-events-none text-slate-400">
              <ChevronDown size={12} />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setExpanded(v => !v)}
            className="w-6 h-6 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors"
          >
            {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="w-6 h-6 rounded-lg hover:bg-red-50 flex items-center justify-center text-red-400 hover:text-red-600 transition-colors"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
      {expanded && (
        <div className="p-3 bg-white">{renderForm()}</div>
      )}
    </div>
  );
};

// ─── Keyword Tag Input ────────────────────────────────────────────────────────
const TagInput = ({ tags, onChange, placeholder }) => {
  const [inputVal, setInputVal] = useState('');

  const handleKeyDown = (e) => {
    if ((e.key === 'Enter' || e.key === ',') && inputVal.trim()) {
      e.preventDefault();
      const newTag = inputVal.trim().toLowerCase().replace(/,/g, '');
      if (newTag && !tags.includes(newTag)) {
        onChange([...tags, newTag]);
      }
      setInputVal('');
    } else if (e.key === 'Backspace' && !inputVal && tags.length > 0) {
      onChange(tags.slice(0, -1));
    }
  };

  return (
    <div className="flex flex-wrap gap-1.5 min-h-[36px] bg-slate-50 border border-slate-200 rounded-xl px-2 py-1.5 focus-within:border-blue-400 focus-within:bg-white transition-colors">
      {tags.map((tag) => (
        <span
          key={tag}
          className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-500"
        >
          {tag}
          <button onClick={() => onChange(tags.filter(t => t !== tag))} className="hover:text-blue-900">
            <X size={9} />
          </button>
        </span>
      ))}
      <input
        value={inputVal}
        onChange={e => setInputVal(e.target.value)}
        onKeyDown={handleKeyDown}
        className="flex-1 min-w-[80px] text-[12px] bg-transparent border-none focus:outline-none text-slate-700"
        placeholder={tags.length === 0 ? placeholder : ''}
      />
    </div>
  );
};

// ─── Main NodeConfigPanel ─────────────────────────────────────────────────────
const NodeConfigPanel = ({ node, nodes, edges, onUpdate, onDelete, onClose }) => {
  if (!node) {
    return (
      <aside
        className="h-full flex flex-col items-center justify-center bg-white border-l border-slate-100 text-center px-6"
        style={{ width: 300 }}
      >
        <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mb-3">
          <MessageSquare size={20} className="text-slate-400" />
        </div>
        <p className="text-[13px] font-600 text-slate-500">Select a node to configure it</p>
        <p className="text-[11px] text-slate-400 mt-1">Click any node on the canvas</p>
      </aside>
    );
  }

  const getParentButtonIds = () => {
    if (!edges || !nodes || !node) return [];
    const parentEdges = edges.filter(e => String(e.target) === String(node.id));
    const parentIds = [];
    
    parentEdges.forEach(edge => {
      const parent = nodes.find(n => String(n.id) === String(edge.source));
      if (!parent) return;
      
      const resps = parent.data?.responses || [];
      resps.forEach(resp => {
        if (resp.response_type === 'interactive_buttons') {
          const btns = resp.response_config?.buttons || [];
          btns.forEach(btn => {
            if (btn.id) parentIds.push({ id: btn.id, label: btn.title || btn.text || btn.id, sourceLabel: parent.data?.label || 'Parent' });
          });
        } else if (resp.response_type === 'interactive_list') {
          const sections = resp.response_config?.sections || [];
          sections.forEach(section => {
            const rows = section.rows || [];
            rows.forEach(row => {
              if (row.id) parentIds.push({ id: row.id, label: row.title || row.id, sourceLabel: parent.data?.label || 'Parent' });
            });
          });
        }
      });
    });
    
    return parentIds;
  };

  const meta = NODE_TYPE_META[node.data.node_type] || NODE_TYPE_META.text;
  const data = node.data;

  const updateData = (patch) => onUpdate(node.id, patch);
  const updateResponse = (idx, resp) => {
    const responses = [...(data.responses || [])];
    responses[idx] = resp;
    updateData({ responses });
  };
  const deleteResponse = (idx) => {
    updateData({ responses: data.responses.filter((_, i) => i !== idx) });
  };
  const addResponse = () => {
    updateData({
      responses: [...(data.responses || []), {
        id: Date.now(),
        sort_order: (data.responses?.length || 0) + 1,
        response_type: 'text',
        response_config: { body: '' },
        is_active: 1,
      }]
    });
  };

  return (
    <aside
      className="h-full flex flex-col bg-white border-l border-slate-100 overflow-hidden"
      style={{ width: 300 }}
    >
      {/* Panel header */}
      <div
        className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-100"
        style={{ background: meta.bgColor }}
      >
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ background: meta.color }}
        >
          <MessageSquare size={13} color="#fff" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[12px] font-700 text-slate-800 leading-none">{meta.label}</p>
          <p className="text-[10px] text-slate-500 mt-0.5 leading-none">{meta.description}</p>
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
          <X size={16} />
        </button>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto custom-scrollbar px-4 py-3 space-y-4">
        {/* Node label */}
        <div>
          <label className="text-[11px] font-600 text-slate-600 block mb-1 uppercase tracking-wider">Node Label</label>
          <input
            value={data.label || ''}
            onChange={e => updateData({ label: e.target.value })}
            className="w-full text-[13px] font-600 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-400 focus:bg-white transition-colors"
            placeholder="Node name..."
          />
        </div>

        {/* Node key */}
        <div>
          <label className="text-[11px] font-600 text-slate-600 block mb-1 uppercase tracking-wider flex items-center gap-1">
            <Hash size={10} /> Node Key
          </label>
          <input
            value={data.node_key || ''}
            onChange={e => updateData({ node_key: e.target.value.replace(/\s/g, '_').toLowerCase() })}
            className="w-full text-[12px] font-mono bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-400 focus:bg-white transition-colors"
            placeholder="node_key"
          />
        </div>

        {/* Trigger keywords */}
        <div>
          <label className="text-[11px] font-600 text-slate-600 block mb-1 uppercase tracking-wider flex items-center gap-1">
            <Tag size={10} /> Trigger Keywords
          </label>
          <TagInput
            tags={data.trigger_keywords || []}
            onChange={tags => updateData({ trigger_keywords: tags })}
            placeholder="hi, hello… (press Enter)"
          />
        </div>

        {/* Trigger button IDs */}
        {!data.is_root && (() => {
          const parentButtons = getParentButtonIds();
          return (
            <div className="space-y-2">
              <div>
                <label className="text-[11px] font-600 text-slate-600 block mb-1 uppercase tracking-wider flex items-center gap-1">
                  <Hash size={10} /> Trigger Button IDs
                </label>
                <TagInput
                  tags={data.trigger_button_ids || []}
                  onChange={ids => updateData({ trigger_button_ids: ids })}
                  placeholder="Type custom & press Enter…"
                />
              </div>
              
              {parentButtons.length > 0 && (
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5 space-y-1.5">
                  <p className="text-[9px] font-700 text-slate-400 uppercase tracking-wider">
                    Quick Add Parent Buttons:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {parentButtons.map((btn) => {
                      const isAdded = (data.trigger_button_ids || []).includes(btn.id);
                      return (
                        <button
                          key={btn.id}
                          type="button"
                          onClick={() => {
                            const current = data.trigger_button_ids || [];
                            if (isAdded) {
                              updateData({ trigger_button_ids: current.filter(id => id !== btn.id) });
                            } else {
                              updateData({ trigger_button_ids: [...current, btn.id] });
                            }
                          }}
                          className={`text-[10px] px-2.5 py-1 rounded-lg border font-600 transition-all active:scale-95 text-left flex items-center gap-1.5 cursor-pointer ${
                            isAdded
                              ? 'bg-blue-50 border-blue-200 text-blue-600 font-700'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <span className="font-800">{isAdded ? '✓' : '+'}</span>
                          <span className="max-w-[120px] truncate">{btn.label}</span>
                          <span className="text-[8px] text-slate-400 font-400 font-mono">({btn.id})</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* Delay config */}
        {data.node_type === 'delay' && (
          <div>
            <label className="text-[11px] font-600 text-slate-600 block mb-1 uppercase tracking-wider">Delay (seconds)</label>
            <input
              type="number"
              value={data.delay_seconds || 5}
              min={1}
              max={300}
              onChange={e => updateData({ delay_seconds: parseInt(e.target.value) })}
              className="w-full text-[13px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-400 focus:bg-white"
            />
          </div>
        )}

        {/* Condition config */}
        {data.node_type === 'condition' && (
          <div className="space-y-3">
            <div>
              <label className="text-[11px] font-600 text-slate-600 block mb-1 uppercase tracking-wider">Condition Variable</label>
              <input
                value={data.condition_variable || ''}
                onChange={e => updateData({ condition_variable: e.target.value })}
                className="w-full text-[13px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-400 focus:bg-white transition-colors"
                placeholder="e.g. {{contact_zodiac}}"
              />
            </div>
            <div>
              <label className="text-[11px] font-600 text-slate-600 block mb-1 uppercase tracking-wider">Operator</label>
              <select
                value={data.condition_operator || 'equals'}
                onChange={e => updateData({ condition_operator: e.target.value })}
                className="w-full text-[13px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-400 focus:bg-white transition-colors"
              >
                <option value="equals">Equals</option>
                <option value="not_equals">Does Not Equal</option>
                <option value="contains">Contains</option>
                <option value="is_set">Is Set / Exists</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-600 text-slate-600 block mb-1 uppercase tracking-wider">Value to Match</label>
              <input
                value={data.condition_value || ''}
                onChange={e => updateData({ condition_value: e.target.value })}
                className="w-full text-[13px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-400 focus:bg-white transition-colors"
                placeholder="e.g. aries"
              />
            </div>
          </div>
        )}

        {/* AI Response config */}
        {data.node_type === 'ai' && (
          <div className="space-y-3">
            <div>
              <label className="text-[11px] font-600 text-slate-600 block mb-1 uppercase tracking-wider">AI System Prompt</label>
              <textarea
                value={data.ai_prompt || ''}
                onChange={e => updateData({ ai_prompt: e.target.value })}
                rows={4}
                className="w-full text-[12px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 resize-none focus:outline-none focus:border-blue-400 focus:bg-white transition-colors"
                placeholder="Act as Acharya Shastri, answer zodiac queries..."
              />
            </div>
            <div>
              <label className="text-[11px] font-600 text-slate-600 block mb-1 uppercase tracking-wider">AI Model</label>
              <select
                value={data.ai_model || 'gemini-1.5-pro'}
                onChange={e => updateData({ ai_model: e.target.value })}
                className="w-full text-[13px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-400 focus:bg-white transition-colors"
              >
                <option value="gemini-1.5-pro">Gemini 1.5 Pro (Recommended)</option>
                <option value="gemini-1.5-flash">Gemini 1.5 Flash (Fast)</option>
                <option value="gpt-4o">GPT-4o (OpenAI)</option>
              </select>
            </div>
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-[11px] font-600 text-slate-600 uppercase tracking-wider">Creativity (Temp)</label>
                <span className="text-[11px] font-700 text-slate-500">{data.ai_temperature ?? 0.7}</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={data.ai_temperature ?? 0.7}
                onChange={e => updateData({ ai_temperature: parseFloat(e.target.value) })}
                className="w-full h-1 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
            </div>
          </div>
        )}

        {/* Catalog config */}
        {data.node_type === 'catalog' && (
          <div className="space-y-3">
            <div>
              <label className="text-[11px] font-600 text-slate-600 block mb-1 uppercase tracking-wider">Facebook Catalog ID</label>
              <input
                value={data.catalog_id || ''}
                onChange={e => updateData({ catalog_id: e.target.value })}
                className="w-full text-[13px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-400 focus:bg-white transition-colors"
                placeholder="e.g. 102948572019"
              />
            </div>
            <div>
              <label className="text-[11px] font-600 text-slate-600 block mb-1 uppercase tracking-wider">Product Category Filter</label>
              <input
                value={data.catalog_category || ''}
                onChange={e => updateData({ catalog_category: e.target.value })}
                className="w-full text-[13px] bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-400 focus:bg-white transition-colors"
                placeholder="e.g. gems_and_stones"
              />
            </div>
          </div>
        )}

        {/* Responses editor */}
        {!['condition', 'delay', 'ai', 'catalog'].includes(data.node_type) && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[11px] font-600 text-slate-600 uppercase tracking-wider">Responses</label>
              <button
                onClick={addResponse}
                className="flex items-center gap-1 text-[11px] text-blue-600 hover:text-blue-700 font-600"
              >
                <Plus size={11} /> Add
              </button>
            </div>
            <div className="space-y-2">
              {(data.responses || []).map((resp, idx) => (
                <ResponseEditor
                  key={resp.id || idx}
                  response={resp}
                  onChange={(r) => updateResponse(idx, r)}
                  onDelete={() => deleteResponse(idx)}
                />
              ))}
              {(!data.responses || data.responses.length === 0) && (
                <div className="text-center py-4 border-2 border-dashed border-slate-200 rounded-xl">
                  <p className="text-[11px] text-slate-400">No responses yet</p>
                  <button onClick={addResponse} className="text-[11px] text-blue-500 hover:text-blue-700 mt-1 font-600">
                    + Add first response
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer — Delete node */}
      <div className="px-4 py-3 border-t border-slate-100">
        <button
          onClick={() => onDelete(node.id)}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-[12px] font-600 text-red-500 hover:bg-red-50 hover:text-red-600 transition-colors border border-red-100"
        >
          <Trash2 size={13} />
          Delete Node
        </button>
      </div>
    </aside>
  );
};

export default NodeConfigPanel;
