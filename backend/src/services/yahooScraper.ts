// Fetch current market prices from Yahoo Finance

import axios, { AxiosError } from 'axios';
import { marketDataCache } from './cacheService';

interface YahooFinanceResponse {
  chart: {
    result: Array<{
      meta: {
        symbol: string;
        regularMarketPrice?: number;
        previousClose?: number;
        currency?: string;
      };
    }>;
    error: {
      code: string;
      description: string;
    } | null;
  };
}

export interface StockPrice {
  symbol: string;
  cmp: number | null;
  currency: string;
  lastUpdated: Date;
  source: 'yahoo_finance';
  error?: string;
}

const YAHOO_API_BASE = 'https://query1.finance.yahoo.com/v8/finance/chart';
const REQUEST_TIMEOUT = 5000;
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000;
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

export function formatYahooSymbol(symbol: string, exchange: 'NSE' | 'BSE'): string {
  const suffix = exchange === 'NSE' ? 'NS' : 'BO';
  return `${symbol}.${suffix}`;
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function fetchStockPrice(
  yahooSymbol: string,
  retryCount: number = 0
): Promise<StockPrice> {
  const cached = marketDataCache.get(yahooSymbol) as StockPrice | null;
  if (cached) {
    console.log(`[Yahoo Scraper] Cache HIT for ${yahooSymbol}`);
    return cached;
  }

  console.log(`[Yahoo Scraper] Cache MISS for ${yahooSymbol}, fetching...`);

  const url = `${YAHOO_API_BASE}/${yahooSymbol}`;
  const params = {
    interval: '1d',
    range: '1d',
  };

  try {
    const response = await axios.get<YahooFinanceResponse>(url, {
      params,
      timeout: REQUEST_TIMEOUT,
      headers: {
        'User-Agent': USER_AGENT,
        'Accept': 'application/json',
      },
    });

    const result = response.data?.chart?.result?.[0];
    const error = response.data?.chart?.error;

    if (error) {
      const stockPrice: StockPrice = {
        symbol: yahooSymbol,
        cmp: null,
        currency: 'INR',
        lastUpdated: new Date(),
        source: 'yahoo_finance',
        error: `Yahoo API Error: ${error.description}`,
      };
      marketDataCache.set(yahooSymbol, stockPrice);
      return stockPrice;
    }

    if (!result) {
      throw new Error('No result data in Yahoo response');
    }

    const cmp = result.meta.regularMarketPrice ?? result.meta.previousClose ?? null;
    const currency = result.meta.currency ?? 'INR';

    if (cmp === null) {
      throw new Error('No price data available in response');
    }

    const stockPrice: StockPrice = {
      symbol: yahooSymbol,
      cmp,
      currency,
      lastUpdated: new Date(),
      source: 'yahoo_finance',
    };

    marketDataCache.set(yahooSymbol, stockPrice);

    console.log(`[Yahoo Scraper] Fetched ${yahooSymbol}: ₹${cmp}`);
    return stockPrice;

  } catch (error) {
    const errorMessage = getErrorMessage(error);
    console.error(`[Yahoo Scraper] Error fetching ${yahooSymbol}:`, errorMessage);
    console.error(`[Yahoo Scraper] Error details:`, {
      symbol: yahooSymbol,
      attempt: retryCount + 1,
      maxRetries: MAX_RETRIES,
      errorType: error instanceof AxiosError ? error.code : 'Unknown',
      timestamp: new Date().toISOString(),
    });

    const shouldRetry = shouldRetryError(error);

    if (shouldRetry && retryCount < MAX_RETRIES) {
      const delay = RETRY_DELAY * Math.pow(2, retryCount);
      console.log(`[Yahoo Scraper] Retrying ${yahooSymbol} in ${delay}ms... (attempt ${retryCount + 1}/${MAX_RETRIES})`);

      await sleep(delay);
      return fetchStockPrice(yahooSymbol, retryCount + 1);
    }

    const stockPrice: StockPrice = {
      symbol: yahooSymbol,
      cmp: null,
      currency: 'INR',
      lastUpdated: new Date(),
      source: 'yahoo_finance',
      error: shouldRetry
        ? `Failed after ${MAX_RETRIES} retries: ${errorMessage}`
        : errorMessage,
    };

    const cacheTime = isClientError(error) ? 60000 : 5000;
    marketDataCache.set(yahooSymbol, stockPrice, cacheTime);
    return stockPrice;
  }
}

export async function fetchMultipleStockPrices(
  yahooSymbols: string[]
): Promise<StockPrice[]> {
  console.log(`[Yahoo Scraper] Fetching ${yahooSymbols.length} stocks in parallel...`);

  const results = await Promise.allSettled(
    yahooSymbols.map(symbol => fetchStockPrice(symbol))
  );

  return results.map((result, index) => {
    if (result.status === 'fulfilled') {
      return result.value;
    } else {
      const symbol = yahooSymbols[index] || 'UNKNOWN';
      console.error(`[Yahoo Scraper] Unexpected rejection for ${symbol}`);
      return {
        symbol,
        cmp: null,
        currency: 'INR',
        lastUpdated: new Date(),
        source: 'yahoo_finance' as const,
        error: 'Unexpected error',
      };
    }
  });
}
function getErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    if (error.code === 'ECONNABORTED') {
      return 'Request timeout';
    }
    if (error.response) {
      return `HTTP ${error.response.status}: ${error.response.statusText}`;
    }
    if (error.request) {
      return 'No response from server (network error)';
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Unknown error';
}

function isClientError(error: unknown): boolean {
  if (error instanceof AxiosError && error.response) {
    const status = error.response.status;
    return status >= 400 && status < 500;
  }
  return false;
}

function shouldRetryError(error: unknown): boolean {
  if (isClientError(error)) {
    return false;
  }
  return true;
}
