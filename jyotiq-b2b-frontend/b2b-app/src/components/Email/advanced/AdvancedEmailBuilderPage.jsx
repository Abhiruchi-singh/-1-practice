import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useToast } from '../../shared/Toast';
import { useLanguage } from '../../../i18n';
import emailService from '../../../services/emailService';
import { getMetaExampleValueForAttribute } from '../../../utils/templateAttributes';
import { extractEmailVariables } from '../emailUtils';
import { compileForSave } from './compileEmailHtml';
import { extractDesignFromHtml } from './designMarker';
import { createStarterDesign } from './designDocument';
import { useEmailBuilder } from './useEmailBuilder';
import BuilderCanvas from './BuilderCanvas';
import BuilderSidebar from './BuilderSidebar';
import BuilderReviewStep from './BuilderReviewStep';
import AppDownloadInsertModal from './AppDownloadInsertModal';
import {
  destroyEmailAdvancedBuilderTour,
  startFullEmailAdvancedBuilderTour,
} from '../../../tour/emailAdvancedBuilderTour.js';

export default function AdvancedEmailBuilderPage() {
  const { templateId: templateIdParam } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { t, language } = useLanguage();

  const templateId = useMemo(() => {
    const parsed = Number(templateIdParam);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [templateIdParam]);

  const isEdit = templateId != null;

  const [loading, setLoading] = useState(isEdit);
  const [builderStep, setBuilderStep] = useState('design');
  const [templateName, setTemplateName] = useState('');
  const [subject, setSubject] = useState('');
  const [saving, setSaving] = useState(false);
  const [device, setDevice] = useState('desktop');
  const [appDownloadModalOpen, setAppDownloadModalOpen] = useState(false);

  const initialDesign = useMemo(() => createStarterDesign(), []);

  const builder = useEmailBuilder(initialDesign);

  useEffect(() => () => destroyEmailAdvancedBuilderTour(), []);

  const handleStartTour = useCallback(() => {
    startFullEmailAdvancedBuilderTour({
      setSidebarTab: builder.setSidebarTab,
      onClearSelection: builder.clearSelection,
      setBuilderStep,
      t,
      language,
    });
  }, [builder.setSidebarTab, builder.clearSelection, t, language]);

  useEffect(() => {
    if (!isEdit) return undefined;
    let cancelled = false;

    (async () => {
      try {
        setLoading(true);
        const record = await emailService.getEmailTemplate(templateId);
        if (cancelled) return;
        const html = String(record?.bodyHtml ?? '').trim();
        const parsed = extractDesignFromHtml(html);
        setTemplateName(record?.templateName ?? '');
        setSubject(record?.subject ?? '');
        builder.resetDesign(parsed ?? createStarterDesign());
      } catch (err) {
        if (!cancelled) {
          toast.error(err?.message || t('email.loadTemplateError'));
          navigate('/dashboard/email/templates');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once per templateId
  }, [templateId, isEdit]);

  const variables = useMemo(
    () => extractEmailVariables(subject, compileForSave(builder.design)),
    [subject, builder.design],
  );

  const exampleValues = useMemo(
    () =>
      variables.map((varName) =>
        String(getMetaExampleValueForAttribute({ attrKey: varName }) ?? '').trim(),
      ),
    [variables],
  );

  const buildExamples = useCallback(
    () =>
      variables.map((varName) =>
        String(getMetaExampleValueForAttribute({ attrKey: varName }) ?? '').trim(),
      ),
    [variables],
  );

  const handleContinueToReview = useCallback(() => {
    if (!builder.design.rows.length) {
      toast.error(t('email.advancedBuilder.emptySaveError'));
      return;
    }
    destroyEmailAdvancedBuilderTour();
    builder.clearSelection();
    setBuilderStep('review');
  }, [builder, toast, t]);

  const handleBackToEditor = useCallback(() => {
    setBuilderStep('design');
  }, []);

  const handleSave = useCallback(async () => {
    const name = templateName.trim();
    const subj = subject.trim();
    if (!name || !subj) {
      return;
    }
    if (!builder.design.rows.length) {
      toast.error(t('email.advancedBuilder.emptySaveError'));
      setBuilderStep('design');
      return;
    }

    const bodyHtml = compileForSave(builder.design);

    try {
      setSaving(true);
      if (isEdit) {
        await emailService.updateEmailTemplate({
          templateId,
          templateName: name,
          subject: subj,
          bodyHtml,
          variables,
          examples: buildExamples(),
        });
        toast.success(t('email.editSuccess'));
      } else {
        await emailService.createEmailTemplate({
          templateName: name,
          subject: subj,
          bodyHtml,
          variables,
          examples: buildExamples(),
        });
        toast.success(t('email.createSuccess'));
      }
      navigate('/dashboard/email/templates');
    } catch (err) {
      toast.error(
        err?.message || (isEdit ? t('email.editError') : t('email.createError')),
      );
    } finally {
      setSaving(false);
    }
  }, [
    templateName,
    subject,
    builder.design,
    isEdit,
    templateId,
    variables,
    buildExamples,
    toast,
    t,
    navigate,
  ]);

  const openAppDownloadModal = useCallback(() => {
    builder.setSidebarTab('content');
    setAppDownloadModalOpen(true);
  }, [builder]);

  const handleAppDownloadConfirm = useCallback(
    (formValues) => {
      builder.insertAppDownload(formValues);
      toast.success(t('email.advancedBuilder.appBlockAdded'));
    },
    [builder, toast, t],
  );

  if (loading) {
    return (
      <div className="flex h-full min-h-[320px] flex-1 items-center justify-center bg-[#f0f2f5]">
        <Loader2 size={28} className="animate-spin text-[#1d4ed8]" />
      </div>
    );
  }

  if (builderStep === 'review') {
    return (
      <div className="flex h-full min-h-0 w-full flex-col overflow-hidden">
        <BuilderReviewStep
          templateName={templateName}
          onTemplateNameChange={setTemplateName}
          subject={subject}
          onSubjectChange={setSubject}
          design={builder.design}
          variables={variables}
          exampleValues={exampleValues}
          device={device}
          onDeviceChange={setDevice}
          onBackToEditor={handleBackToEditor}
          onSave={handleSave}
          saving={saving}
          isEdit={isEdit}
        />
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-[#f0f2f5]">
      <AppDownloadInsertModal
        isOpen={appDownloadModalOpen}
        onClose={() => setAppDownloadModalOpen(false)}
        onConfirm={handleAppDownloadConfirm}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <BuilderCanvas
          design={builder.design}
          selectedBlockId={builder.selectedBlockId}
          selectedRowId={builder.selectedRowId}
          device={device}
          onDeviceChange={setDevice}
          canUndo={builder.canUndo}
          canRedo={builder.canRedo}
          onUndo={builder.undo}
          onRedo={builder.redo}
          onSelectBlock={builder.selectBlock}
          onSelectRow={builder.selectRow}
          onClearSelection={builder.clearSelection}
          onDropBlock={builder.handleDropBlock}
          onMoveBlock={builder.handleMoveBlock}
          onRemoveBlock={builder.handleRemoveBlock}
          onDuplicateRow={builder.handleDuplicateRow}
          onRemoveRow={builder.handleRemoveRow}
          onMoveRow={builder.handleMoveRow}
          onAddRow={builder.handleAddRow}
          onDropBlockOnEmptyCanvas={builder.handleDropBlockOnEmptyCanvas}
        />
        <BuilderSidebar
          sidebarTab={builder.sidebarTab}
          onTabChange={builder.setSidebarTab}
          design={builder.design}
          selectedBlockId={builder.selectedBlockId}
          onAddRow={builder.handleAddRow}
          onUpdateSettings={builder.handleUpdateSettings}
          onUpdateBlock={builder.handleUpdateBlock}
          onRemoveBlock={builder.handleRemoveBlock}
          onDuplicateBlock={builder.handleDuplicateBlock}
          onClearSelection={builder.clearSelection}
          onOpenAppDownload={openAppDownloadModal}
          onAddBlockFromPalette={builder.handleAddBlockFromPalette}
          onContinueToReview={handleContinueToReview}
          onStartTour={handleStartTour}
        />
      </div>
    </div>
  );
}
