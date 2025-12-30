
'use client';

import React from 'react';
import { usePortfolioData } from '@/lib/hooks/usePortfolioData';
import { PortfolioSummary } from '@/components/PortfolioSummary';
import { PortfolioTable } from '@/components/PortfolioTable';
import { ProgressBar } from '@/components/ui/ProgressBar';

function LoadingSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
        <p className="text-gray-600 font-medium">Loading  portfolio...</p>
        <p className="text-sm text-gray-400 mt-2">Fetching live market data</p>
      </div>
    </div>
  );
}

interface ErrorDisplayProps {
  error: string;
  onRetry: () => void;
}

function ErrorDisplay({ error, onRetry }: ErrorDisplayProps) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white rounded-lg border-2 border-red-200 p-8 shadow-lg">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Failed to Load Portfolio
          </h2>
          <p className="text-gray-600 mb-6">{error}</p>

          <div className="space-y-3">
            <button
              onClick={onRetry}
              className="w-full bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>

            <div className="text-sm text-gray-500">
              <p className="font-medium mb-2">Common issues:</p>
              <ul className="text-left space-y-1 pl-4">
                <li>• Backend server not running (start on port 3001)</li>
                <li>• Network connectivity issues</li>
                <li>• External APIs (Yahoo/Google) temporarily unavailable</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          No Stocks in Portfolio
        </h2>
        <p className="text-gray-600">
          Add stocks to see your portfolio dashboard
        </p>
      </div>
    </div>
  );
}

export default function PortfolioPage() {
  const {
    data,
    sectorSummaries,
    totalInvestment,
    totalPresentValue,
    totalGainLoss,
    lastUpdated,
    loading,
    error,
    isRefreshing,
    refetch,
    isOnline,
    isPaused,
    togglePause,
  } = usePortfolioData();

  if (loading && !isRefreshing) {
    return <LoadingSpinner />;
  }

  if (error && data.length === 0) {
    return <ErrorDisplay error={error} onRetry={refetch} />;
  }

  if (data.length === 0) {
    return <EmptyState />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <ProgressBar isLoading={loading || isRefreshing} />

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!isOnline && (
          <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <div>
                <p className="font-medium text-red-900">You are offline</p>
                <p className="text-sm text-red-700">Auto-refresh is paused. Data updates will resume when connection is restored.</p>
              </div>
            </div>
          </div>
        )}

        {error && data.length > 0 && (
          <div className="mb-4 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div>
                  <p className="font-medium text-yellow-900">
                    Failed to refresh data
                  </p>
                  <p className="text-sm text-yellow-700">{error}</p>
                  <p className="text-xs text-yellow-600 mt-1">
                    Showing cached data from {lastUpdated ? new Date(lastUpdated).toLocaleTimeString() : 'N/A'}
                  </p>
                </div>
              </div>
              <button
                onClick={refetch}
                className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors text-sm font-medium"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        <div className="mb-8">
          <PortfolioSummary
            totalInvestment={totalInvestment}
            totalPresentValue={totalPresentValue}
            totalGainLoss={totalGainLoss}
            stockCount={data.length}
            sectorCount={sectorSummaries.length}
            lastUpdated={lastUpdated}
            isRefreshing={isRefreshing}
            isPaused={isPaused}
            togglePause={togglePause}
            refetch={refetch}
          />
        </div>

        <div className="mb-8">
          <PortfolioTable data={data} isRefreshing={isRefreshing} />
        </div>

      </div>
    </div>
  );
}
