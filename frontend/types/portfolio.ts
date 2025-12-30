// Type definitions for portfolio app

// Static portfolio data (user's holdings)
export interface StaticStockData {
  id: string;
  stockName: string;
  purchasePrice: number;
  quantity: number;
  sector: string;
  exchange: 'NSE' | 'BSE';
  symbol: string;
}

// Live market data (scraped from Yahoo/Google Finance)
export interface LiveMarketData {
  symbol: string;
  cmp: number | null;
  peRatio: number | null;
  latestEarnings: string | null;
  lastUpdated: string;
  error?: string;
}

// Enriched portfolio row (static + live + calculated fields)
export interface PortfolioRow {
  id: string;
  stockName: string;
  purchasePrice: number;
  quantity: number;
  sector: string;
  exchange: 'NSE' | 'BSE';
  symbol: string;
  cmp: number | null;
  peRatio: number | null;
  latestEarnings: string | null;
  lastUpdated: Date;
  investment: number;
  presentValue: number | null;
  gainLoss: number | null;
  gainLossPercent: number | null;
  portfolioPercent: number;
}

// Sector aggregation for grouped table rows
export interface SectorSummary {
  sector: string;
  totalInvestment: number;
  totalPresentValue: number | null;
  totalGainLoss: number | null;
  portfolioPercent: number;
  stockCount: number;
}

// API response types
export interface PortfolioApiResponse {
  success: boolean;
  data: PortfolioRow[];
  sectorSummaries: SectorSummary[];
  totalInvestment: number;
  totalPresentValue: number | null;
  totalGainLoss: number | null;
  lastUpdated: Date;
  error?: string;
}

export interface MarketDataApiResponse {
  success: boolean;
  data: LiveMarketData[];
  error?: string;
}

export type FetchStatus = 'idle' | 'loading' | 'success' | 'error';

export interface PortfolioState {
  status: FetchStatus;
  data: PortfolioRow[];
  sectorSummaries: SectorSummary[];
  error: string | null;
  lastUpdated: string | null;
}

export type YahooSymbol = `${string}.${'NS' | 'BO'}`;

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}
