// API client for calling backend routes

import { PortfolioApiResponse } from '@/types/portfolio';
import { logApiError } from '@/lib/utils/errorTracking';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '';
const DEFAULT_TIMEOUT = 15000;

export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public response?: any
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeout: number = DEFAULT_TIMEOUT
): Promise<Response> {
  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), timeout);

  try {
    const signal = options.signal
      ? AbortSignal.any([timeoutController.signal, options.signal])
      : timeoutController.signal;

    const response = await fetch(url, {
      ...options,
      signal,
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error && error.name === 'AbortError') {
      if (timeoutController.signal.aborted) {
        throw new ApiError('Request timeout', 408);
      }
      throw new ApiError('Request cancelled', 499);
    }
    throw error;
  }
}

export async function fetchPortfolio(signal?: AbortSignal): Promise<PortfolioApiResponse> {
  try {
    console.log('[API Client] Fetching portfolio data...');

    const url = `${API_BASE_URL}/api/stocks`;
    const response = await fetchWithTimeout(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      signal,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new ApiError(
        errorData.error || `HTTP ${response.status}: ${response.statusText}`,
        response.status,
        errorData
      );
    }

    const rawData = await response.json();

    if (!rawData || typeof rawData.success !== 'boolean') {
      throw new ApiError('Invalid response format from API');
    }

    if (!rawData.success && rawData.error) {
      throw new ApiError(rawData.error, 500, rawData);
    }

    const data: PortfolioApiResponse = {
      ...rawData,
      data: rawData.data.map((row: any) => ({
        ...row,
        lastUpdated: new Date(row.lastUpdated),
      })),
      lastUpdated: new Date(rawData.lastUpdated),
    };

    console.log('[API Client] Portfolio data fetched successfully');
    console.log(`[API Client] Stocks: ${data.data.length}, Sectors: ${data.sectorSummaries.length}`);

    return data;
  } catch (error) {
    console.error('[API Client] Error fetching portfolio:', error);

    logApiError(
      '/api/stocks',
      'GET',
      error instanceof ApiError ? error.statusCode : undefined,
      error as Error
    );

    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof Error) {
      throw new ApiError(error.message);
    }

    throw new ApiError('Unknown error occurred');
  }
}

export async function healthCheck(): Promise<boolean> {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/api/portfolio`, {
      method: 'HEAD',
    });
    return response.ok;
  } catch {
    return false;
  }
}
