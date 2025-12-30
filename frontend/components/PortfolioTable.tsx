
'use client';

import React, { useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getGroupedRowModel,
  getExpandedRowModel,
  getSortedRowModel,
  flexRender,
  createColumnHelper,
  type ColumnDef,
  type Row,
} from '@tanstack/react-table';
import { PortfolioRow } from '@/types/portfolio';

interface PortfolioTableProps {
  data: PortfolioRow[];
  isRefreshing?: boolean;
}

const columnHelper = createColumnHelper<PortfolioRow>();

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

function getGainLossColor(value: number | null): string {
  if (value === null) return 'text-gray-500';
  return value >= 0 ? 'text-green-600 font-semibold' : 'text-red-600 font-semibold';
}

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 5) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

const columns: ColumnDef<PortfolioRow, any>[] = [
  columnHelper.accessor('sector', {
    id: 'sector',
    header: 'Sector',
  }),

  columnHelper.accessor('stockName', {
    id: 'stockName',
    header: 'Stock Name',
    cell: (info) => (
      <div className="font-medium text-gray-900">{info.getValue()}</div>
    ),
    aggregationFn: 'count',
    aggregatedCell: ({ row }) => (
      <div className="flex items-center gap-2">
        <button
          onClick={row.getToggleExpandedHandler()}
          className="text-blue-600 hover:text-blue-800"
        >
          {row.getIsExpanded() ? '▼' : '▶'}
        </button>
        <span className="font-bold text-lg text-gray-900">
          {row.getValue('sector')} ({row.subRows.length} stocks)
        </span>
      </div>
    ),
  }),

  columnHelper.accessor('exchange', {
    id: 'exchange',
    header: 'Exchange',
    cell: (info) => (
      <div className="flex items-center gap-2">
        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
          {info.getValue()}
        </span>
        <span className="text-sm text-gray-600">{info.row.original.symbol}</span>
      </div>
    ),
  }),

  columnHelper.accessor('purchasePrice', {
    id: 'purchasePrice',
    header: 'Purchase Price',
    cell: (info) => (
      <div className="text-right font-mono text-sm">
        {formatCurrency(info.getValue())}
      </div>
    ),
  }),

  columnHelper.accessor('quantity', {
    id: 'quantity',
    header: 'Qty',
    cell: (info) => (
      <div className="text-right font-mono text-sm">{info.getValue()}</div>
    ),
    aggregationFn: 'sum',
    aggregatedCell: ({ getValue }) => (
      <div className="text-right font-bold">{getValue()} shares</div>
    ),
  }),

  columnHelper.accessor('investment', {
    id: 'investment',
    header: 'Investment',
    cell: (info) => (
      <div className="text-right font-mono text-sm">
        {formatCurrency(info.getValue())}
      </div>
    ),
    aggregationFn: 'sum',
    aggregatedCell: ({ getValue }) => (
      <div className="text-right font-bold text-lg">
        {formatCurrency(getValue())}
      </div>
    ),
  }),

  columnHelper.accessor('cmp', {
    id: 'cmp',
    header: 'CMP',
    cell: (info) => (
      <div className="text-right font-mono text-sm text-blue-600 font-semibold">
        {formatCurrency(info.getValue())}
      </div>
    ),
  }),

  columnHelper.accessor('presentValue', {
    id: 'presentValue',
    header: 'Present Value',
    cell: (info) => (
      <div className="text-right font-mono text-sm">
        {formatCurrency(info.getValue())}
      </div>
    ),
    aggregationFn: (columnId, leafRows) => {
      const values = leafRows.map((row) => row.getValue(columnId) as number | null);
      if (values.some((v) => v === null)) return null;
      return values.reduce((sum, v) => (sum as number) + v!, 0) as number;
    },
    aggregatedCell: ({ getValue }) => (
      <div className="text-right font-bold text-lg">
        {formatCurrency(getValue() as number | null)}
      </div>
    ),
  }),

  columnHelper.accessor('gainLoss', {
    id: 'gainLoss',
    header: 'Gain/Loss',
    cell: (info) => {
      const gainLoss = info.getValue();
      const percent = info.row.original.gainLossPercent;
      return (
        <div className="text-right">
          <div className={`font-mono text-sm ${getGainLossColor(gainLoss)}`}>
            {formatCurrency(gainLoss)}
          </div>
          <div className={`text-xs ${getGainLossColor(percent)}`}>
            {formatPercent(percent)}
          </div>
        </div>
      );
    },
    aggregationFn: (columnId, leafRows) => {
      const values = leafRows.map((row) => row.getValue(columnId) as number | null);
      if (values.some((v) => v === null)) return null;
      return values.reduce((sum, v) => (sum as number) + v!, 0) as number;
    },
    aggregatedCell: ({ getValue, row }) => {
      const totalGainLoss = getValue() as number | null;
      const sectorInvestment = row.subRows.reduce(
        (sum, r) => sum + r.original.investment,
        0
      );
      const percent =
        totalGainLoss !== null && sectorInvestment > 0
          ? (totalGainLoss / sectorInvestment) * 100
          : null;

      return (
        <div className="text-right">
          <div className={`font-bold text-lg ${getGainLossColor(totalGainLoss)}`}>
            {formatCurrency(totalGainLoss)}
          </div>
          <div className={`text-sm ${getGainLossColor(percent)}`}>
            {formatPercent(percent)}
          </div>
        </div>
      );
    },
  }),

  columnHelper.accessor('portfolioPercent', {
    id: 'portfolioPercent',
    header: 'Portfolio %',
    cell: (info) => (
      <div className="text-right font-mono text-sm">
        {info.getValue().toFixed(2)}%
      </div>
    ),
    aggregationFn: (columnId, leafRows, childRows) => {
      const sectorInvestment = leafRows.reduce(
        (sum, row) => sum + (row.getValue('investment') as number),
        0
      );
      return sectorInvestment;
    },
    aggregatedCell: ({ getValue, row, table }) => {
      const sectorInvestment = getValue() as number;
      const totalInvestment = (table.options.meta as any)?.totalInvestment || 1;
      const percent = totalInvestment > 0 ? (sectorInvestment / totalInvestment) * 100 : 0;

      return (
        <div className="text-right font-bold">
          {percent.toFixed(2)}%
        </div>
      );
    },
  }),

  columnHelper.accessor('peRatio', {
    id: 'peRatio',
    header: 'P/E Ratio',
    cell: (info) => {
      const value = info.getValue();
      return (
        <div className="text-right font-mono text-sm">
          {value !== null ? value.toFixed(2) : '—'}
        </div>
      );
    },
  }),

  columnHelper.accessor('latestEarnings', {
    id: 'latestEarnings',
    header: 'Latest Earnings',
    cell: (info) => (
      <div className="text-sm text-gray-600 max-w-xs truncate">
        {info.getValue() || '—'}
      </div>
    ),
  }),

  columnHelper.accessor('lastUpdated', {
    id: 'lastUpdated',
    header: 'Data Age',
    cell: (info) => {
      const lastUpdated = info.getValue();
      const timeAgo = formatTimeAgo(lastUpdated);
      const fullTime = lastUpdated.toLocaleTimeString();

      return (
        <div className="text-right">
          <div className="text-xs text-gray-600 font-medium">{timeAgo}</div>
          <div className="text-xs text-gray-400" title={lastUpdated.toLocaleString()}>
            {fullTime}
          </div>
        </div>
      );
    },
    aggregatedCell: ({ row }) => {
      const mostRecent = row.subRows.reduce((latest: Date, r) => {
        const rowTime = r.original.lastUpdated.getTime();
        const latestTime = latest.getTime();
        return rowTime > latestTime ? r.original.lastUpdated : latest;
      }, new Date(0));

      return (
        <div className="text-right">
          <div className="text-xs text-gray-600 font-bold">{formatTimeAgo(mostRecent)}</div>
        </div>
      );
    },
  }),
];

const PortfolioTable = React.memo(function PortfolioTable({ data, isRefreshing = false }: PortfolioTableProps) {
  const enrichedData = useMemo(() => {
    const totalInvestment = data.reduce((sum, stock) => {
      const investment = stock.purchasePrice * stock.quantity;
      return sum + investment;
    }, 0);

    return data.map((stock) => {
      const investment = stock.purchasePrice * stock.quantity;
      const presentValue = stock.cmp !== null ? stock.cmp * stock.quantity : null;
      const gainLoss = presentValue !== null ? presentValue - investment : null;
      const gainLossPercent = gainLoss !== null && investment > 0
        ? (gainLoss / investment) * 100
        : null;
      const portfolioPercent = totalInvestment > 0
        ? (investment / totalInvestment) * 100
        : 0;

      return {
        ...stock,
        investment,
        presentValue,
        gainLoss,
        gainLossPercent,
        portfolioPercent,
      };
    });
  }, [data]);

  const totalInvestment = useMemo(() => {
    return enrichedData.reduce((sum, stock) => sum + stock.investment, 0);
  }, [enrichedData]);

  const memoizedColumns = useMemo(() => columns, []);

  const table = useReactTable({
    data: enrichedData,
    columns: memoizedColumns,
    getCoreRowModel: getCoreRowModel(),
    getGroupedRowModel: getGroupedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    getSortedRowModel: getSortedRowModel(),
    initialState: {
      grouping: ['sector'],
      expanded: true,
    },
    meta: {
      totalInvestment,
    },
  });

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 shadow-sm relative">
      {isRefreshing && (
        <div className="absolute inset-0 bg-white/50 backdrop-blur-sm flex items-center justify-center z-10 rounded-lg">
          <div className="bg-white px-6 py-4 rounded-lg shadow-lg border border-blue-200">
            <div className="flex items-center gap-3">
              <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
              <span className="text-sm font-medium text-gray-700">Refreshing data...</span>
            </div>
          </div>
        </div>
      )}

      <table className="min-w-full divide-y divide-gray-200" aria-busy={isRefreshing}>
        <thead className="bg-gray-50">
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                if (header.column.id === 'sector') return null;

                return (
                  <th
                    key={header.id}
                    className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    <div className="flex items-center gap-2">
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                      {{
                        asc: ' ▲',
                        desc: ' ▼',
                      }[header.column.getIsSorted() as string] ?? null}
                    </div>
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>

        <tbody className="bg-white divide-y divide-gray-200">
          {table.getRowModel().rows.map((row) => {
            const isGroupRow = row.getIsGrouped();

            return (
              <tr
                key={row.id}
                className={`
                  ${isGroupRow ? 'bg-gray-100 font-bold' : 'hover:bg-gray-50'}
                  ${isGroupRow ? 'border-t-2 border-gray-300' : ''}
                `}
              >
                {row.getVisibleCells().map((cell) => {
                  if (cell.column.id === 'sector') return null;

                  return (
                    <td
                      key={cell.id}
                      className={`px-4 py-3 whitespace-nowrap ${
                        isGroupRow ? 'text-base' : 'text-sm'
                      }`}
                    >
                      {cell.getIsGrouped() ? (
                        <>{cell.getValue()}</>
                      ) : cell.getIsAggregated() ? (
                        flexRender(
                          cell.column.columnDef.aggregatedCell ??
                            cell.column.columnDef.cell,
                          cell.getContext()
                        )
                      ) : cell.getIsPlaceholder() ? null : (
                        flexRender(cell.column.columnDef.cell, cell.getContext())
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>

      {data.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          No portfolio data available
        </div>
      )}
    </div>
  );
});

export { PortfolioTable };
export default PortfolioTable;
