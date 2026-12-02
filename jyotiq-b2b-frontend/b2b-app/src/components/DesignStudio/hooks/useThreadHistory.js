import { useState, useCallback, useEffect } from 'react';
import { getThreadHistory } from '../../../services/designStudioService.js';
import { getStoredBusiness } from '../../../utils/authSessionStorage.js'; // 1. Import helper
import { useDesignStudioT } from '../designStudioI18n';

const useThreadHistory = ({ limit = 10, autoFetch = true } = {}) => {
  const tx = useDesignStudioT();
  const [threads, setThreads] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const tenantId = getStoredBusiness()?.id; // Get the tenant ID

  const fetchPage = useCallback(async (page) => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await getThreadHistory(page, limit);
      const items = result?.threads ?? result?.data ?? result ?? [];
      const total = result?.totalPages ?? result?.total_pages ?? 1;
      setThreads(Array.isArray(items) ? items : []);
      setTotalPages(total);
      setCurrentPage(page);
    } catch (err) {
      setError(err.message || tx('errLoadHistory'));
    } finally {
      setIsLoading(false);
    }
  }, [limit, tx]);

  // 2. Only fetch when autoFetch is true AND tenantId has loaded
  useEffect(() => {
    if (autoFetch && tenantId) {
      fetchPage(1);
    }
  }, [autoFetch, fetchPage, tenantId]);

  const loadPage = useCallback((page) => {
    if (tenantId) fetchPage(page);
  }, [fetchPage, tenantId]);

  const refetch = useCallback(() => {
    if (tenantId) fetchPage(currentPage);
  }, [fetchPage, currentPage, tenantId]);

  const mostRecentTemplate = threads.find((t) => t.status === 'review') ?? null;

  return {
    threads,
    mostRecentTemplate,
    currentPage,
    totalPages,
    isLoading,
    error,
    loadPage,
    refetch,
  };
};

export default useThreadHistory;
