import { useState, useRef, useCallback } from 'react';
import {
  generateCampaign,
  getGenerationStatus,
  resumeGeneration,
  retryCampaign,
  uploadImageFile,
} from '../../../services/designStudioService.js';
import { useDesignStudioT } from '../designStudioI18n';

const POLL_INTERVAL_MS = 2500;
const TERMINAL_STATUSES = new Set(['review', 'failed', 'clarifying']);

/**
 * useDesignStudio
 *
 * Manages the full async generation lifecycle:
 *   idle → pending → generating → clarifying | review | failed
 *
 * Usage:
 *   const { status, composedTemplate, clarifyingQuestions, error,
 *           isLoading, startGeneration, submitAnswers, requestRetry,
 *           uploadImage, uploadedImageUrl, clearUploadedImage, reset } = useDesignStudio();
 */
const useDesignStudio = () => {
  const tx = useDesignStudioT();
  const [threadUuid, setThreadUuid] = useState(null);
  const [status, setStatus] = useState('idle');
  const [clarifyingQuestions, setClarifyingQuestions] = useState(null);
  const [composedTemplate, setComposedTemplate] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Image upload state (Scenario B)
  const [uploadedImageUrl, setUploadedImageUrl] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  const intervalRef = useRef(null);

  // ─── Helpers ────────────────────────────────────────────────────────────────

  const stopPolling = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const applyStatusResponse = useCallback((statusData) => {
    const s = statusData?.status;
    setStatus(s);

    if (s === 'clarifying') {
      setClarifyingQuestions(statusData.clarifying_questions ?? []);
      stopPolling();
    } else if (s === 'review') {
      setComposedTemplate(statusData.composed_template);
      setIsLoading(false);
      stopPolling();
    } else if (s === 'failed') {
      setError(statusData.error_message || tx('errGenerationFailed'));
      setIsLoading(false);
      stopPolling();
    }
  }, [stopPolling, tx]);

  const startPolling = useCallback((uuid) => {
    stopPolling();
    intervalRef.current = setInterval(async () => {
      try {
        const statusData = await getGenerationStatus(uuid);
        applyStatusResponse(statusData);
      } catch (err) {
        console.error('[useDesignStudio] Poll error:', err);
        // Keep polling — transient network errors shouldn't stop the loop
      }
    }, POLL_INTERVAL_MS);
  }, [stopPolling, applyStatusResponse]);

  // ─── Image Upload (Scenario B) ───────────────────────────────────────────────

  const uploadImage = useCallback(async (file) => {
    setIsUploading(true);
    setUploadError(null);
    try {
      const reader = new FileReader();
      const base64 = await new Promise((resolve, reject) => {
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const cdnUrl = await uploadImageFile(base64);
      setUploadedImageUrl(cdnUrl);
      return cdnUrl;
    } catch (err) {
      setUploadError(err.message || tx('errImageUploadFailed'));
      throw err;
    } finally {
      setIsUploading(false);
    }
  }, [tx]);

  const clearUploadedImage = useCallback(() => {
    setUploadedImageUrl(null);
    setUploadError(null);
  }, []);

  // ─── Actions ─────────────────────────────────────────────────────────────────

  const startGeneration = useCallback(async (payload) => {
    stopPolling();
    setError(null);
    setClarifyingQuestions(null);
    setComposedTemplate(null);
    setIsLoading(true);
    setStatus('pending');

    try {
      const result = await generateCampaign(payload);
      const uuid = result?.threadUuid;
      if (!uuid) throw new Error('No threadUuid returned from generate');
      setThreadUuid(uuid);
      setStatus('generating');
      startPolling(uuid);
    } catch (err) {
      setError(err.message || tx('errStartGeneration'));
      setStatus('failed');
      setIsLoading(false);
    }
  }, [stopPolling, startPolling, tx]);

  const submitAnswers = useCallback(async (answers) => {
    if (!threadUuid) return;
    setError(null);
    setClarifyingQuestions(null);
    setIsLoading(true);
    setStatus('generating');

    try {
      await resumeGeneration(threadUuid, answers);
      startPolling(threadUuid);
    } catch (err) {
      setError(err.message || tx('errSubmitAnswers'));
      setStatus('failed');
      setIsLoading(false);
    }
  }, [threadUuid, startPolling, tx]);

  const requestRetry = useCallback(async (retryPayload) => {
    if (!threadUuid) return;
    setError(null);
    setComposedTemplate(null);
    setIsLoading(true);
    setStatus('generating');

    try {
      await retryCampaign(threadUuid, retryPayload);
      startPolling(threadUuid);
    } catch (err) {
      setError(err.message || tx('errRequestRetry'));
      setStatus('failed');
      setIsLoading(false);
    }
  }, [threadUuid, startPolling, tx]);

  const reset = useCallback(() => {
    stopPolling();
    setThreadUuid(null);
    setStatus('idle');
    setClarifyingQuestions(null);
    setComposedTemplate(null);
    setError(null);
    setIsLoading(false);
    setUploadedImageUrl(null);
    setUploadError(null);
  }, [stopPolling]);

  return {
    // State
    threadUuid,
    status,
    clarifyingQuestions,
    composedTemplate,
    error,
    isLoading,
    // Image upload
    uploadedImageUrl,
    isUploading,
    uploadError,
    // Actions
    startGeneration,
    submitAnswers,
    requestRetry,
    uploadImage,
    clearUploadedImage,
    reset,
  };
};

export default useDesignStudio;
