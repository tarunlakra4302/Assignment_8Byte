// Auto-refreshing portfolio data hook

'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { fetchPortfolio } from '@/lib/api';
import { PortfolioRow, SectorSummary } from '@/types/portfolio';

const AUTO_REFRESH_INTERVAL = 15000;
const INITIAL_FETCH_DELAY = 0;

export interface UsePortfolioDataReturn {
  // Data
  data: PortfolioRow[];
  sectorSummaries: SectorSummary[];
  totalInvestment: number;
  totalPresentValue: number | null;
  totalGainLoss: number | null;
  lastUpdated: Date | null;
  loading: boolean;
  error: string | null;
  isRefreshing: boolean;
  isOnline: boolean;
  isPaused: boolean;
  refetch: () => Promise<void>;
  clearError: () => void;
  togglePause: () => void;
}

export function usePortfolioData(): UsePortfolioDataReturn {
  const [data, setData] = useState<PortfolioRow[]>([]);
  const [sectorSummaries, setSectorSummaries] = useState<SectorSummary[]>([]);
  const [totalInvestment, setTotalInvestment] = useState<number>(0);
  const [totalPresentValue, setTotalPresentValue] = useState<number | null>(null);
  const [totalGainLoss, setTotalGainLoss] = useState<number | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [retryCount, setRetryCount] = useState<number>(0);
  const [nextRetryDelay, setNextRetryDelay] = useState<number>(1000);

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isFetchingRef = useRef<boolean>(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchData = useCallback(async (isInitialLoad: boolean = false) => {
    if (isFetchingRef.current) {
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();

    try {
      isFetchingRef.current = true;

      if (isInitialLoad) {
        setLoading(true);
      } else {
        setIsRefreshing(true);
      }

      setError(null);

      const response = await fetchPortfolio(abortControllerRef.current.signal);

      setData(response.data);
      setSectorSummaries(response.sectorSummaries);
      setTotalInvestment(response.totalInvestment);
      setTotalPresentValue(response.totalPresentValue);
      setTotalGainLoss(response.totalGainLoss);
      setLastUpdated(response.lastUpdated);

      setRetryCount(0);
      setNextRetryDelay(1000);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }

      console.error('[usePortfolioData] Error:', err);

      let errorMessage = 'Failed to fetch portfolio data';

      if (err instanceof Error) {
        errorMessage = err.message;
      }

      setError(errorMessage);

      setRetryCount((prev) => {
        const newCount = prev + 1;
        const delay = Math.min(1000 * Math.pow(2, newCount), 30000);
        setNextRetryDelay(delay);

        if (retryTimeoutRef.current) {
          clearTimeout(retryTimeoutRef.current);
        }

        retryTimeoutRef.current = setTimeout(() => {
          fetchData(false);
        }, delay);

        return newCount;
      });
    } finally {
      isFetchingRef.current = false;
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  const refetch = useCallback(async () => {
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
    }
    setRetryCount(0);
    setNextRetryDelay(1000);
    await fetchData(false);
  }, [fetchData]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const togglePause = useCallback(() => {
    setIsPaused(prev => !prev);
  }, []);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchData(true);
    }, INITIAL_FETCH_DELAY);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [fetchData]);

  useEffect(() => {
    const startInterval = () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }

      intervalRef.current = setInterval(async () => {
        if (isPaused || !isOnline) {
          return;
        }

        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }

        await fetchData(false);

        startInterval();
      }, AUTO_REFRESH_INTERVAL);
    };

    startInterval();

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
        retryTimeoutRef.current = null;
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, [fetchData, isPaused, isOnline]);

  return {
    data,
    sectorSummaries,
    totalInvestment,
    totalPresentValue,
    totalGainLoss,
    lastUpdated,
    loading,
    error,
    isRefreshing,
    isOnline,
    isPaused,
    refetch,
    clearError,
    togglePause,
  };
}
