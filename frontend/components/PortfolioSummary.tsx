
'use client';

import React, { useState, useEffect } from 'react';
import { getMarketStatus, getMarketStatusColor, getMarketStatusBadgeColor } from '@/lib/utils/marketStatus';

interface PortfolioSummaryProps {
  totalInvestment: number;
  totalPresentValue: number | null;
  totalGainLoss: number | null;
  stockCount: number;
  sectorCount: number;
  lastUpdated: Date | null;
  isRefreshing?: boolean;
  isPaused?: boolean;
  togglePause?: () => void;
  refetch?: () => void;
}

function formatCurrency(value: number | null): string {
  if (value === null) return '—';
  return `₹${value.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatPercent(value: number | null): string {
  if (value === null) return '—';
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
}

const PortfolioSummary = React.memo(function PortfolioSummary({
  totalInvestment,
  totalPresentValue,
  totalGainLoss,
  stockCount,
  sectorCount,
  lastUpdated,
  isRefreshing = false,
  isPaused = false,
  togglePause,
  refetch,
}: PortfolioSummaryProps) {
  const [marketStatus, setMarketStatus] = useState(getMarketStatus());

  useEffect(() => {
    const interval = setInterval(() => {
      setMarketStatus(getMarketStatus());
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const gainLossPercent = totalGainLoss !== null && totalInvestment > 0
    ? (totalGainLoss / totalInvestment) * 100
    : null;

  const isPositive = totalGainLoss !== null && totalGainLoss >= 0;
  const gainLossColor = totalGainLoss === null
    ? 'text-gray-500'
    : isPositive
    ? 'text-green-600'
    : 'text-red-600';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-3xl font-bold text-gray-900">Portfolio Dashboard</h1>

          <div className={`flex items-center gap-2 px-4 py-2 rounded-lg border-2 ${getMarketStatusColor(marketStatus.isOpen)}`}>
            <span className="relative flex h-3 w-3">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${getMarketStatusBadgeColor(marketStatus.isOpen)} opacity-75`}></span>
              <span className={`relative inline-flex rounded-full h-3 w-3 ${getMarketStatusBadgeColor(marketStatus.isOpen)}`}></span>
            </span>
            <div>
              <div className="text-sm font-bold">{marketStatus.statusText}</div>
              <div className="text-xs opacity-75">{marketStatus.nextEvent}</div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-sm text-gray-500">
            {isRefreshing ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Updating...
              </span>
            ) : lastUpdated ? (
              <span>
                Last updated: {lastUpdated.toLocaleTimeString()}
                <span className="ml-2 text-xs text-gray-400">(Auto-refreshes every 15s)</span>
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            {refetch && (
              <button
                onClick={refetch}
                disabled={isRefreshing}
                className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-lg transition-all text-sm font-medium"
                title="Refresh data now"
              >
                <svg
                  className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refresh
              </button>
            )}

            {togglePause && (
              <button
                onClick={togglePause}
                disabled={isRefreshing}
                className="flex items-center gap-2 px-3 py-1.5 bg-gray-600/20 hover:bg-gray-600/40 disabled:bg-gray-300 rounded-lg transition-all text-sm font-medium"
                title="Toggle auto-refresh"
              >
                <span className="text-base">{isPaused ? '▶' : '❚❚'}</span>
                <span>{isPaused ? 'Resume' : 'Pause'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
          <div className="text-sm font-medium text-gray-500 mb-1">
            Total Investment
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {formatCurrency(totalInvestment)}
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
          <div className="text-sm font-medium text-gray-500 mb-1">
            Current Value
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {formatCurrency(totalPresentValue)}
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
          <div className="text-sm font-medium text-gray-500 mb-1">
            Total Gain/Loss
          </div>
          <div className={`text-2xl font-bold ${gainLossColor}`}>
            {formatCurrency(totalGainLoss)}
          </div>
          <div className={`text-sm font-semibold ${gainLossColor}`}>
            {formatPercent(gainLossPercent)}
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
          <div className="text-sm font-medium text-gray-500 mb-1">
            Total Stocks
          </div>
          <div className="text-2xl font-bold text-gray-900">
            {stockCount}
          </div>
          <div className="text-sm text-gray-500">
            Across {sectorCount} sectors
          </div>
        </div>

        <div className={`rounded-lg border-2 p-6 shadow-sm ${
          isPositive ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
        }`}>
          <div className="text-sm font-medium text-gray-500 mb-1">
            Overall Returns
          </div>
          <div className={`text-3xl font-bold ${gainLossColor}`}>
            {gainLossPercent !== null ? (
              <>
                {isPositive ? '↑' : '↓'} {Math.abs(gainLossPercent).toFixed(2)}%
              </>
            ) : (
              '—'
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

export { PortfolioSummary };
export default PortfolioSummary;
