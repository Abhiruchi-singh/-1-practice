import { useCallback, useEffect, useLayoutEffect, useState } from 'react';

/**
 * Shared positioning + dismiss logic for portaled menus/dropdowns.
 * Avoids clipping by ancestors with overflow:hidden (app shell, scroll panels, etc.).
 */
export function usePortalPopover({
  open,
  onOpenChange,
  panelId,
  rootRef,
  panelWidth = 280,
  align = 'left',
}) {
  const [panelPos, setPanelPos] = useState({ top: 0, left: 0, width: panelWidth });

  const updatePanelPosition = useCallback(() => {
    const el = rootRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = Math.max(panelWidth, rect.width);
    const left = align === 'right'
      ? Math.min(Math.max(8, rect.right - width), window.innerWidth - width - 8)
      : Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
    setPanelPos({ top: rect.bottom + 6, left, width });
  }, [align, panelWidth, rootRef]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    updatePanelPosition();
    window.addEventListener('resize', updatePanelPosition);
    window.addEventListener('scroll', updatePanelPosition, true);
    return () => {
      window.removeEventListener('resize', updatePanelPosition);
      window.removeEventListener('scroll', updatePanelPosition, true);
    };
  }, [open, updatePanelPosition]);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointer = (event) => {
      const target = event.target;
      if (rootRef.current?.contains(target)) return;
      const panel = document.getElementById(panelId);
      if (panel?.contains(target)) return;
      onOpenChange(false);
    };

    const handleKey = (event) => {
      if (event.key === 'Escape') onOpenChange(false);
    };

    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('touchstart', handlePointer, { passive: true });
    window.addEventListener('keydown', handleKey);

    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('touchstart', handlePointer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onOpenChange, panelId, rootRef]);

  return panelPos;
}
