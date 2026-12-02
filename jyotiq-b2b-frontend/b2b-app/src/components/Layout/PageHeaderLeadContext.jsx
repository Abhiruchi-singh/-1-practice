import React, { createContext, useContext } from 'react';

/**
 * Dashboard chrome contract:
 * - `null`  → outside DashboardLayout (PageWrapper uses local fallback header)
 * - object  → inside DashboardLayout; page title portals into `leadSlotRef.current`
 *
 * Uses a stable ref (not useState) so navigations can portal on the first render
 * without waiting for a leadEl state update.
 */
const PageHeaderLeadContext = createContext(null);

export const PageHeaderLeadProvider = PageHeaderLeadContext.Provider;

export const usePageHeaderLead = () => useContext(PageHeaderLeadContext);

export default PageHeaderLeadContext;
