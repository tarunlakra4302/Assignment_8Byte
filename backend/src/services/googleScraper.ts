// Scrape P/E ratio and earnings from Google Finance

import axios, { AxiosError } from 'axios';
import * as cheerio from 'cheerio';
import { marketDataCache } from './cacheService';

export interface StockFundamentals {
  symbol: string;
  peRatio: number | null;
  latestEarnings: string | null;
  lastUpdated: Date;
  source: 'google_finance';
  error?: string;
}

const MOCK_MODE = process.env.MOCK_GOOGLE_FINANCE === 'true';
const GOOGLE_FINANCE_BASE = 'https://www.google.com/finance/quote';
const REQUEST_TIMEOUT = 8000;
const MAX_RETRIES = 2;
const RETRY_DELAY = 2000;

const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
  'Accept-Encoding': 'gzip, deflate, br',
  'Referer': 'https://www.google.com/',
  'DNT': '1',
  'Connection': 'keep-alive',
  'Upgrade-Insecure-Requests': '1',
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
  'Sec-Fetch-Site': 'same-origin',
  'Cache-Control': 'max-age=0',
};

export function formatGoogleSymbol(symbol: string, exchange: 'NSE' | 'BSE'): string {
  const suffix = exchange === 'NSE' ? 'NSE' : 'BOM';
  return `${symbol}:${suffix}`;
}

function buildGoogleFinanceUrl(googleSymbol: string): string {
  return `${GOOGLE_FINANCE_BASE}/${googleSymbol}`;
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function generateMockFundamentals(googleSymbol: string): StockFundamentals {
  const hash = googleSymbol.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const peRatio = 10 + (hash % 40) + Math.random() * 5;
  const quarters = ['Q1', 'Q2', 'Q3', 'Q4'];
  const quarter = quarters[hash % 4];
  const year = 2024;
  const earningsValue = (1000 + (hash % 5000)) * 10;
  const latestEarnings = `${quarter} ${year}: ₹${earningsValue.toLocaleString('en-IN')} Cr`;

  console.log(`[Google Scraper - MOCK MODE] Generated data for ${googleSymbol}`);

  return {
    symbol: googleSymbol,
    peRatio: parseFloat(peRatio.toFixed(2)),
    latestEarnings,
    lastUpdated: new Date(),
    source: 'google_finance',
  };
}

function extractPERatio($: cheerio.CheerioAPI): number | null {
  try {
    const peLabel = $('div:contains("P/E ratio")').first();

    if (peLabel.length > 0) {
      let peValue = peLabel.next().text().trim();

      if (!peValue || peValue === '—' || peValue === '-') {
        peValue = peLabel.parent().next().text().trim();
      }

      const cleaned = peValue.replace(/,/g, '');
      const parsed = parseFloat(cleaned);

      if (!isNaN(parsed) && parsed > 0) {
        return parsed;
      }
    }

    const peDataAttr = $('[data-metric="PE"]').text().trim();
    if (peDataAttr) {
      const parsed = parseFloat(peDataAttr.replace(/,/g, ''));
      if (!isNaN(parsed)) return parsed;
    }

    const allText = $('body').text();
    const peMatch = allText.match(/P\/E\s*ratio[:\s]+(\d+\.?\d*)/i);
    if (peMatch && peMatch[1]) {
      const parsed = parseFloat(peMatch[1]);
      if (!isNaN(parsed)) return parsed;
    }

    return null;
  } catch (error) {
    console.error('[Google Scraper] Error parsing P/E ratio:', error);
    return null;
  }
}

function isValidEarningsData(text: string | null): boolean {
  if (!text) return false;

  // Reject if contains HTML tags
  if (text.includes('<') || text.includes('>')) {
    return false;
  }

  // Reject if too long (likely garbage)
  if (text.length > 100) {
    return false;
  }

  // Reject if contains suspicious patterns
  if (text.includes('Markets') || text.includes('Europe') || text.includes('Currencies')) {
    return false;
  }

  return true;
}

function extractLatestEarnings($: cheerio.CheerioAPI): string | null {
  try {
    const earningsLabel = $('div:contains("Latest earnings")').first();

    if (earningsLabel.length > 0) {
      const earningsValue = earningsLabel.next().text().trim();
      if (earningsValue && earningsValue !== '—' && isValidEarningsData(earningsValue)) {
        return earningsValue;
      }
    }

    const financialsSection = $('div:contains("Financials")').first();
    if (financialsSection.length > 0) {
      const earningsText = financialsSection.parent().find('div:contains("₹")').first().text().trim();
      if (earningsText && isValidEarningsData(earningsText)) {
        return earningsText;
      }
    }

    const allText = $('body').text();
    const earningsMatch = allText.match(/(Q[1-4]\s+\d{4})[:\s]+(₹[\d,]+\s*(Cr|Lakh|Billion)?)/i);
    if (earningsMatch) {
      const extracted = `${earningsMatch[1]}: ${earningsMatch[2]}`;
      if (isValidEarningsData(extracted)) {
        return extracted;
      }
    }

    return null;
  } catch (error) {
    console.error('[Google Scraper] Error parsing earnings:', error);
    return null;
  }
}

export async function fetchStockFundamentals(
  googleSymbol: string,
  retryCount: number = 0
): Promise<StockFundamentals> {
  if (MOCK_MODE) {
    console.log(`[Google Scraper] MOCK MODE enabled for ${googleSymbol}`);
    const mockData = generateMockFundamentals(googleSymbol);
    const cacheKey = `google_${googleSymbol}`;
    marketDataCache.set(cacheKey, mockData);
    return mockData;
  }

  const cacheKey = `google_${googleSymbol}`;
  const cached = marketDataCache.get(cacheKey) as StockFundamentals | null;

  if (cached) {
    console.log(`[Google Scraper] Cache HIT for ${googleSymbol}`);
    return cached;
  }

  console.log(`[Google Scraper] Cache MISS for ${googleSymbol}, fetching...`);

  const url = buildGoogleFinanceUrl(googleSymbol);

  try {
    console.log(`[Google Scraper] Fetching ${url}`);

    const response = await axios.get(url, {
      timeout: REQUEST_TIMEOUT,
      headers: BROWSER_HEADERS,
      maxRedirects: 5,
    });

    const $ = cheerio.load(response.data);

    const pageTitle = $('title').text();
    if (pageTitle.toLowerCase().includes('unusual traffic') ||
        pageTitle.toLowerCase().includes('captcha')) {
      throw new Error('Bot detection triggered - CAPTCHA required');
    }

    const peRatio = extractPERatio($);
    const latestEarnings = extractLatestEarnings($);

    console.log(`[Google Scraper] ${googleSymbol} - P/E: ${peRatio ?? 'N/A'}, Earnings: ${latestEarnings ?? 'N/A'}`);

    const fundamentals: StockFundamentals = {
      symbol: googleSymbol,
      peRatio,
      latestEarnings,
      lastUpdated: new Date(),
      source: 'google_finance',
    };

    marketDataCache.set(cacheKey, fundamentals);

    return fundamentals;
  } catch (error) {
    const errorMessage = getErrorMessage(error);
    console.error(`[Google Scraper] Error fetching ${googleSymbol}:`, errorMessage);
    console.error(`[Google Scraper] Error details:`, {
      symbol: googleSymbol,
      attempt: retryCount + 1,
      maxRetries: MAX_RETRIES,
      errorType: error instanceof AxiosError ? error.code : 'Unknown',
      timestamp: new Date().toISOString(),
    });

    if (errorMessage.includes('CAPTCHA') || errorMessage.includes('Bot detection')) {
      console.error('[Google Scraper] Bot detection triggered - stopping retries');

      const fundamentals: StockFundamentals = {
        symbol: googleSymbol,
        peRatio: null,
        latestEarnings: null,
        lastUpdated: new Date(),
        source: 'google_finance',
        error: 'Bot detection triggered - please try again later',
      };

      marketDataCache.set(cacheKey, fundamentals, 30000);
      return fundamentals;
    }

    if (retryCount < MAX_RETRIES) {
      const delay = RETRY_DELAY * Math.pow(2, retryCount);
      console.log(`[Google Scraper] Retrying ${googleSymbol} in ${delay}ms... (${retryCount + 1}/${MAX_RETRIES})`);

      await sleep(delay);
      return fetchStockFundamentals(googleSymbol, retryCount + 1);
    }

    const fundamentals: StockFundamentals = {
      symbol: googleSymbol,
      peRatio: null,
      latestEarnings: null,
      lastUpdated: new Date(),
      source: 'google_finance',
      error: `Failed after ${MAX_RETRIES} retries: ${errorMessage}`,
    };

    marketDataCache.set(cacheKey, fundamentals, 10000);
    return fundamentals;
  }
}

export async function fetchMultipleStockFundamentals(
  googleSymbols: string[],
  delayBetweenRequests: number = 1000
): Promise<StockFundamentals[]> {
  console.log(`[Google Scraper] Fetching ${googleSymbols.length} stocks sequentially...`);

  const results: StockFundamentals[] = [];

  for (let i = 0; i < googleSymbols.length; i++) {
    const symbol = googleSymbols[i];
    if (!symbol) {
      results.push({
        symbol: 'UNKNOWN',
        peRatio: null,
        latestEarnings: null,
        lastUpdated: new Date(),
        source: 'google_finance',
        error: 'Invalid symbol',
      });
      continue;
    }
    const fundamentals = await fetchStockFundamentals(symbol);
    results.push(fundamentals);

    if (i < googleSymbols.length - 1) {
      console.log(`[Google Scraper] Waiting ${delayBetweenRequests}ms before next request...`);
      await sleep(delayBetweenRequests);
    }
  }

  return results;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    if (error.code === 'ECONNABORTED') {
      return 'Request timeout';
    }
    if (error.response) {
      if (error.response.status === 403 || error.response.status === 429) {
        return 'Bot detection or rate limit';
      }
      return `HTTP ${error.response.status}: ${error.response.statusText}`;
    }
    if (error.request) {
      return 'No response from server';
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Unknown error';
}
