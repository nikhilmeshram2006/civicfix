import { useCallback, useEffect, useState } from 'react';
import { issueService } from '../services/issueService';
import { useAuth } from './useAuth';
import { useRealtimeRefresh } from './useRealtime';

export function useIssues(initialFilters = {}) {
  const { profile } = useAuth();
  const [filters, setFilters] = useState(initialFilters);
  const [issues, setIssues] = useState([]);
  const [categories, setCategories] = useState([]);
  const [jurisdictions, setJurisdictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAll = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const [issueRows, catRows, jurRows] = await Promise.all([
          issueService.listIssues(filters, profile?.id || null),
          issueService.listCategories(),
          issueService.listJurisdictions(),
        ]);
        setIssues(issueRows);
        setCategories(catRows);
        setJurisdictions(jurRows);
      } catch (err) {
        if (!silent) setError(err.message || 'Failed to load civic reports');
      } finally {
        setLoading(false);
      }
    },
    [filters, profile?.id]
  );

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useRealtimeRefresh(() => fetchAll({ silent: true }));

  return {
    issues,
    categories,
    jurisdictions,
    filters,
    setFilters,
    loading,
    error,
    refresh: fetchAll,
  };
}
