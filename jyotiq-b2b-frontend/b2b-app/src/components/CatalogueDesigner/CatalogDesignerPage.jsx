import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { LayoutGrid, Save } from 'lucide-react';
import PageWrapper from '../Layout/PageWrapper';
import { Button, SpinnerPage } from '../ui';
import { useToast } from '../shared/Toast';
import {
  createConfig,
  createFlow,
  DEFAULT_CATALOG_ID,
  getFullConfig,
  getTenantId,
  updateConfig,
  updateFlow,
} from './catalogCustomizerApi';
import {
  DEFAULT_FLOW,
  DEFAULT_THEME_CONFIG,
  normalizeBool,
  pickDefaultFlow,
  toFlowPayload,
  toThemePayload,
} from './catalogDesignerDefaults';
import { useCatalogDesignerT } from './catalogDesignerI18n';
import { defaultSectionForMode, getBreadcrumbLabel, sectionToNavMode } from './catalogDesignerUtils';
import DesignerNavSidebar from './DesignerNavSidebar';
import DesignerEditorPanel from './DesignerEditorPanel';
import DesignerPhonePreview from './DesignerPhonePreview';
import './catalogDesigner.css';

function mergeConfigFromApi(raw) {
  if (!raw) return { ...DEFAULT_THEME_CONFIG };
  return {
    ...DEFAULT_THEME_CONFIG,
    ...raw,
    topbar_show_logo: normalizeBool(raw.topbar_show_logo),
    topbar_show_name: normalizeBool(raw.topbar_show_name),
    show_stepper: normalizeBool(raw.show_stepper),
    show_order_summary: normalizeBool(raw.show_order_summary),
  };
}

function usableFlows(flows) {
  if (!Array.isArray(flows)) return [];
  return flows.filter((f) => {
    const steps = f?.steps;
    const count = f?.total_steps ?? (Array.isArray(steps) ? steps.length : 0);
    return count > 0 || (Array.isArray(steps) && steps.length > 0);
  });
}

async function bootstrapCatalogDesign(catalogId) {
  const created = await createConfig(catalogId, DEFAULT_THEME_CONFIG);
  const configId = created?.data?.id;
  if (!configId) throw new Error('Failed to create catalogue design config.');
  await createFlow(configId, DEFAULT_FLOW);
  return getFullConfig(getTenantId(), catalogId);
}

function isFlowSection(section) {
  return section?.startsWith('flow');
}

export default function CatalogDesignerPage() {
  const tx = useCatalogDesignerT();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [savingTheme, setSavingTheme] = useState(false);
  const [savingFlow, setSavingFlow] = useState(false);
  const [config, setConfig] = useState(null);
  const [configId, setConfigId] = useState(null);
  const [flows, setFlows] = useState([]);
  const [selectedFlowId, setSelectedFlowId] = useState(null);
  const [navMode, setNavMode] = useState('appearance');
  const [activeSection, setActiveSection] = useState('appearance:colors');
  const [previewStepOrder, setPreviewStepOrder] = useState(1);

  const activeFlows = useMemo(() => usableFlows(flows), [flows]);

  const selectedFlow = useMemo(
    () => activeFlows.find((f) => String(f.id) === String(selectedFlowId)) || null,
    [activeFlows, selectedFlowId],
  );

  const editingFlow = isFlowSection(activeSection);
  const saving = editingFlow ? savingFlow : savingTheme;
  const breadcrumb = useMemo(
    () => getBreadcrumbLabel(activeSection, selectedFlow, tx),
    [activeSection, selectedFlow, tx],
  );

  const applyFullPayload = useCallback((payload) => {
    const cfg = mergeConfigFromApi(payload?.config ?? payload?.data?.config);
    const flowList = usableFlows(payload?.flows ?? payload?.data?.flows ?? []);
    setConfig(cfg);
    setConfigId(cfg.id ?? payload?.config?.id ?? null);
    setFlows(flowList);
    const defaultFlow = pickDefaultFlow(flowList);
    if (defaultFlow?.id) {
      setSelectedFlowId(defaultFlow.id);
      const firstStep = [...(defaultFlow.steps || [])].sort(
        (a, b) => (a.step_order ?? 0) - (b.step_order ?? 0),
      )[0];
      setPreviewStepOrder(firstStep?.step_order ?? 1);
    }
  }, []);

  const loadDesign = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getFullConfig(getTenantId(), DEFAULT_CATALOG_ID);
      applyFullPayload(res?.data ?? res);
    } catch (err) {
      const msg = String(err?.message || '').toLowerCase();
      const notFound = err?.responseCode === '04' || msg.includes('not found') || msg.includes('no config');
      if (notFound) {
        try {
          const boot = await bootstrapCatalogDesign(DEFAULT_CATALOG_ID);
          applyFullPayload(boot?.data ?? boot);
          return;
        } catch (bootErr) {
          toast.error(bootErr?.message || tx('loadError'));
          return;
        }
      }
      toast.error(err?.message || tx('loadError'));
    } finally {
      setLoading(false);
    }
  }, [applyFullPayload, toast, tx]);

  useEffect(() => {
    loadDesign();
  }, [loadDesign]);

  const handleSaveTheme = useCallback(async () => {
    if (!configId || !config) return;
    try {
      setSavingTheme(true);
      const res = await updateConfig(configId, toThemePayload(config));
      setConfig((prev) => ({ ...prev, ...mergeConfigFromApi(res?.data) }));
      toast.success(tx('themeSaved'));
    } catch (err) {
      toast.error(err?.message || tx('saveThemeError'));
    } finally {
      setSavingTheme(false);
    }
  }, [config, configId, toast, tx]);

  const handleSaveFlow = useCallback(async () => {
    if (!configId || !selectedFlow) return;
    try {
      setSavingFlow(true);
      const res = await updateFlow(configId, selectedFlow.id, toFlowPayload(selectedFlow));
      const saved = res?.data;
      setFlows((prev) =>
        usableFlows(prev.map((f) => (String(f.id) === String(saved?.id) ? { ...f, ...saved } : f))),
      );
      toast.success(tx('flowSaved'));
    } catch (err) {
      toast.error(err?.message || tx('saveFlowError'));
    } finally {
      setSavingFlow(false);
    }
  }, [configId, selectedFlow, toast, tx]);

  const handleFlowChange = useCallback((updatedFlow) => {
    setFlows((prev) => prev.map((f) => (String(f.id) === String(updatedFlow.id) ? updatedFlow : f)));
  }, []);

  const handleNavModeChange = useCallback((mode) => {
    setNavMode(mode);
    setActiveSection(defaultSectionForMode(mode));
  }, []);

  const handleSelectFlow = useCallback((flowId) => {
    setSelectedFlowId(flowId);
    setNavMode('flow');
    const flow = activeFlows.find((f) => String(f.id) === String(flowId));
    const firstStep = [...(flow?.steps || [])].sort((a, b) => (a.step_order ?? 0) - (b.step_order ?? 0))[0];
    setPreviewStepOrder(firstStep?.step_order ?? 1);
    setActiveSection('flow:overview');
  }, [activeFlows]);

  const handleSelectSection = useCallback((sectionId) => {
    setActiveSection(sectionId);
    setNavMode(sectionToNavMode(sectionId));
    if (sectionId.startsWith('flow:step:')) {
      const order = Number(sectionId.split(':')[2]);
      if (Number.isFinite(order)) setPreviewStepOrder(order);
    }
  }, []);

  const handleStepLabelChange = useCallback(
    (stepOrder, label) => {
      if (!selectedFlow) return;
      const steps = (selectedFlow.steps || []).map((step) =>
        (step.step_order ?? 0) === stepOrder ? { ...step, step_label: label } : step,
      );
      handleFlowChange({ ...selectedFlow, steps });
    },
    [handleFlowChange, selectedFlow],
  );

  const handlePreviewStepChange = useCallback((order) => {
    setPreviewStepOrder(order);
    setNavMode('flow');
    setActiveSection(`flow:step:${order}`);
  }, []);

  if (loading) {
    return (
      <PageWrapper title={tx('pageTitle')} subtitle={tx('pageSubtitle')} icon={LayoutGrid}>
        <div className="flex flex-1 items-center justify-center bg-[var(--color-app-bg)] py-24">
          <SpinnerPage label={tx('loading')} />
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      title={tx('pageTitle')}
      subtitle={tx('pageSubtitle')}
      icon={LayoutGrid}
      headerRight={
        <Button
          variant="primary"
          size="md"
          loading={saving}
          disabled={editingFlow ? !selectedFlow : !config}
          onClick={editingFlow ? handleSaveFlow : handleSaveTheme}
        >
          <Save size={14} />
          {saving ? tx('saving') : editingFlow ? tx('saveFlow') : tx('saveTheme')}
        </Button>
      }
    >
      <div className="cd-workspace">
        <DesignerNavSidebar
          navMode={navMode}
          onNavModeChange={handleNavModeChange}
          activeSection={activeSection}
          onSelectSection={handleSelectSection}
          flows={activeFlows}
          selectedFlowId={selectedFlowId}
          onSelectFlow={handleSelectFlow}
          selectedFlow={selectedFlow}
          tx={tx}
        />

        <DesignerPhonePreview
          config={config || DEFAULT_THEME_CONFIG}
          flow={selectedFlow}
          previewStepOrder={previewStepOrder}
          onPreviewStepChange={handlePreviewStepChange}
          activeSection={activeSection}
          breadcrumb={breadcrumb}
          tx={tx}
        />

        <DesignerEditorPanel
          activeSection={activeSection}
          config={config || DEFAULT_THEME_CONFIG}
          onConfigChange={setConfig}
          selectedFlow={selectedFlow}
          onFlowChange={handleFlowChange}
          onStepLabelChange={handleStepLabelChange}
          tx={tx}
        />
      </div>
    </PageWrapper>
  );
}
