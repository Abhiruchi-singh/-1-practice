import React, { useEffect, useMemo, useRef, useState } from 'react';
import IconRail, { RAIL_LABEL_KEYS } from './IconRail';
import FlyoutPanel from './FlyoutPanel';
import { railItems, moduleMapping, submenuByPrimary } from './navigationConfig';
import { useLanguage } from '../../i18n';
import { getStoredUser } from '../../utils/authSessionStorage.js';
import { isRailItemRbacAllowed } from '../../utils/rbacAccess.js';

const AppSidebar = ({
  activePrimary,
  onPrimaryChange,
  currentPage,
  setCurrentPage,
  entitlements,
  onLockedClick,
}) => {
  const { t } = useLanguage();
  const [hoverPrimary, setHoverPrimary] = useState(null);
  const [pinnedPrimary, setPinnedPrimary] = useState(null);
  const [insidePanel, setInsidePanel] = useState(false);
  const [anchorTop, setAnchorTop] = useState(20);
  const sidebarRef = useRef(null);
  const closeTimerRef = useRef(null);
  const insidePanelRef = useRef(false);
  const pinnedPrimaryRef = useRef(null);

  const selectedPrimary = hoverPrimary || pinnedPrimary || activePrimary;
  const section = submenuByPrimary[selectedPrimary];
  const panelVisible = Boolean(
    section &&
    isRailItemRbacAllowed(selectedPrimary) &&
    selectedPrimary !== 'Dashboard' &&
    (hoverPrimary || pinnedPrimary || insidePanel)
  );

  const enabledCodes = useMemo(() => {
    if (!Array.isArray(entitlements)) return [];
    return entitlements.filter((e) => e?.isEnabled).map((e) => e.accessCode);
  }, [entitlements]);

  const isRbacAllowed = (itemId) => isRailItemRbacAllowed(itemId, getStoredUser());

  const isEntitlementEnabled = (itemId) => {
    const requiredCode = moduleMapping[itemId];
    if (!requiredCode) return true;
    return enabledCodes.includes(requiredCode);
  };

  const isEnabled = (itemId) => isRbacAllowed(itemId) && isEntitlementEnabled(itemId);

  const isSubmenuEnabled = (itemId) => {
    if (itemId !== 'users') return true;
    const premiumCodes = [
      'WHATSAPP_MARKETING',
      'REVIEWS_MANAGEMENT',
      'CONTENT_MANAGEMENT',
      'BOOKINGS_MANAGEMENT',
      'TEAM_MANAGEMENT',
    ];
    return enabledCodes.some((code) => premiumCodes.includes(code));
  };

  useEffect(() => {
    insidePanelRef.current = insidePanel;
  }, [insidePanel]);

  useEffect(() => {
    pinnedPrimaryRef.current = pinnedPrimary;
  }, [pinnedPrimary]);

  const clearCloseTimer = () => {
    if (!closeTimerRef.current) return;
    window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = null;
  };

  const scheduleHoverClose = (delay = 120) => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      if (!pinnedPrimaryRef.current && !insidePanelRef.current) {
        setHoverPrimary(null);
      }
    }, delay);
  };

  const handleRailHover = (itemId, top, enabled) => {
    clearCloseTimer();
    if (!enabled) {
      if (!pinnedPrimaryRef.current && !insidePanelRef.current) setHoverPrimary(null);
      return;
    }
    setHoverPrimary(itemId);
    if (typeof top === 'number') setAnchorTop(top);
  };

  const handleRailClick = (itemId, enabled, top) => {
    if (!enabled) {
      const fallback = railItems.find((x) => x.id === itemId)?.label || itemId;
      const label = RAIL_LABEL_KEYS[itemId] ? t(RAIL_LABEL_KEYS[itemId], fallback) : fallback;
      const reason = !isRbacAllowed(itemId) ? 'rbac' : 'premium';
      onLockedClick({ id: itemId, label, reason });
      return;
    }
    if (typeof top === 'number') setAnchorTop(top);
    onPrimaryChange(itemId);
    if (itemId === 'Dashboard') {
      clearCloseTimer();
      setCurrentPage('dashboard-view-2');
      setInsidePanel(false);
      setHoverPrimary(null);
      setPinnedPrimary(null);
      return;
    }
    setPinnedPrimary((prev) => (prev === itemId ? null : itemId));
    setHoverPrimary(itemId);
  };

  const handleRailLeave = () => {
    scheduleHoverClose();
  };

  const handlePanelMouseLeave = () => {
    setInsidePanel(false);
    scheduleHoverClose(90);
  };

  useEffect(() => {
    const handleOutsidePointerDown = (event) => {
      if (sidebarRef.current?.contains(event.target)) return;
      clearCloseTimer();
      setInsidePanel(false);
      setHoverPrimary(null);
      setPinnedPrimary(null);
    };

    document.addEventListener('mousedown', handleOutsidePointerDown);
    document.addEventListener('touchstart', handleOutsidePointerDown);
    return () => {
      clearCloseTimer();
      document.removeEventListener('mousedown', handleOutsidePointerDown);
      document.removeEventListener('touchstart', handleOutsidePointerDown);
    };
  }, []);

  return (
    // overflow must stay visible — FlyoutPanel is position:absolute at left:100px
    // and opens outside the 96px rail. overflow-hidden here hid the submenu.
    <div ref={sidebarRef} className="relative z-30 h-full max-h-full min-h-0 shrink-0">
      <IconRail
        railItems={railItems}
        activePrimary={activePrimary}
        onHover={handleRailHover}
        onLeave={handleRailLeave}
        onClick={handleRailClick}
        isEnabled={isEnabled}
        isDashboardVisible={isRbacAllowed('Dashboard')}
      />
      <FlyoutPanel
        section={section}
        currentPage={currentPage}
        onSelectPage={(id) => {
          setCurrentPage(id);
          onPrimaryChange(selectedPrimary);
          setInsidePanel(false);
          setHoverPrimary(null);
          setPinnedPrimary(null);
        }}
        panelVisible={panelVisible}
        onMouseEnter={() => {
          clearCloseTimer();
          setInsidePanel(true);
        }}
        onMouseLeave={handlePanelMouseLeave}
        isItemEnabled={isSubmenuEnabled}
        onLockedClick={onLockedClick}
        anchorTop={anchorTop}
      />
    </div>
  );
};

export default AppSidebar;
