import React, { useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { SOCIAL_NETWORKS, getSocialNetworkById, normalizeSocialNetworkId } from './socialNetworks';
import SocialBrandIcon from './SocialBrandIcon';
import { usePortalPopover } from '../../../hooks/usePortalPopover.js';

export default function SocialNetworkSelect({ value, onChange, className = '' }) {
  const listId = useId();
  const rootRef = useRef(null);
  const [open, setOpen] = useState(false);
  const networkId = normalizeSocialNetworkId(value);
  const selected = getSocialNetworkById(networkId) || SOCIAL_NETWORKS[0];
  const panelPos = usePortalPopover({
    open,
    onOpenChange: setOpen,
    panelId: listId,
    rootRef,
    panelWidth: 220,
    align: 'left',
  });

  const pick = (id) => {
    onChange(id);
    setOpen(false);
  };

  const menu =
    open ? (
      <ul
        id={listId}
        role="listbox"
        style={{
          position: 'fixed',
          top: panelPos.top,
          left: panelPos.left,
          width: panelPos.width,
          zIndex: 1500,
        }}
        className="max-h-[min(280px,50vh)] overflow-y-auto rounded-xl border border-[#e5e7eb] bg-white py-1 shadow-lg custom-scrollbar"
      >
        {SOCIAL_NETWORKS.map((net) => {
          const active = net.id === networkId;
          return (
            <li key={net.id} role="option" aria-selected={active}>
              <button
                type="button"
                onClick={() => pick(net.id)}
                className={`flex w-full items-center gap-2.5 px-2.5 py-2 text-left text-[12px] transition-colors ${
                  active ? 'bg-[#eff6ff] text-[#1e40af]' : 'text-[#374151] hover:bg-[#f8fafc]'
                }`}
              >
                <SocialBrandIcon network={net.id} size={22} />
                <span className="min-w-0 flex-1 truncate font-medium">{net.label}</span>
                {active ? <Check size={14} className="shrink-0 text-[#1d4ed8]" aria-hidden /> : null}
              </button>
            </li>
          );
        })}
      </ul>
    ) : null;

  return (
    <div ref={rootRef} className={`relative ${className}`.trim()}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 w-full items-center gap-2.5 rounded-lg border border-[#e5e7eb] bg-white px-2.5 text-left text-[12px] font-medium text-[#111b21] outline-none transition-colors hover:border-[#bfdbfe] focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#bfdbfe]/50"
      >
        <SocialBrandIcon network={selected.id} size={22} />
        <span className="min-w-0 flex-1 truncate">{selected.label}</span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-[#94a3b8] transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>

      {typeof document !== 'undefined' ? createPortal(menu, document.body) : null}
    </div>
  );
}
