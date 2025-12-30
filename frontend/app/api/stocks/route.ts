// Proxy to backend market data API

import { NextResponse } from 'next/server';
import { PORTFOLIO_HOLDINGS } from '@/lib/portfolioData';
import { PortfolioRow, SectorSummary, PortfolioApiResponse } from '@/types/portfolio';
import { createSectorSummaries } from '@/lib/utils/sectorGrouping';
import { validatePortfolioData } from '@/lib/utils/validation';

const BACKEND_API_URL = process.env.BACKEND_API_URL || 'http://localhost:3001';
const REQUEST_TIMEOUT = 30000;

interface BackendMarketData {
  symbol: string;
  exchange: 'NSE' | 'BSE';
  cmp: number | null;
  currency: string;
  peRatio: number | null;
  latestEarnings: string | null;
  lastUpdated: string;
  sources: {
    price: string;
    fundamentals: string;
  };
  errors?: {
    price?: string;
    fundamentals?: string;
  };
}

interface BackendResponse {
  success: boolean;
  data: BackendMarketData[];
  count: number;
}

export async function GET() {
  try {
    console.log('[Stocks API] Fetching market data for portfolio...');

    // Validate portfolio data at API boundary
    const validation = validatePortfolioData(PORTFOLIO_HOLDINGS);
    if (!validation.isValid) {
      console.error('[Stocks API] Portfolio data validation failed:', validation.errors);
      return NextResponse.json(
        {
          success: false,
          error: `Portfolio data validation failed: ${validation.errors.map(e => e.message).join(', ')}`,
        },
        { status: 400 }
      );
    }

    const stocks = PORTFOLIO_HOLDINGS.map((stock) => ({
      symbol: stock.symbol,
      exchange: stock.exchange,
    }));

    console.log(`[Stocks API] Requesting market data for ${stocks.length} stocks`);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

    try {
      const response = await fetch(`${BACKEND_API_URL}/api/market-data/batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ stocks }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Backend API error: HTTP ${response.status}`);
      }

      const backendData: BackendResponse = await response.json();

      const enrichedData: PortfolioRow[] = PORTFOLIO_HOLDINGS.map((holding) => {
        const marketData = backendData.data.find(
          (d) => d.symbol === holding.symbol && d.exchange === holding.exchange
        );

        const investment = holding.purchasePrice * holding.quantity;
        const presentValue = marketData?.cmp ? marketData.cmp * holding.quantity : null;
        const gainLoss = presentValue !== null ? presentValue - investment : null;
        const gainLossPercent =
          gainLoss !== null && investment > 0 ? (gainLoss / investment) * 100 : null;

        return {
          id: holding.id,
          stockName: holding.stockName,
          symbol: holding.symbol,
          exchange: holding.exchange,
          sector: holding.sector,
          purchasePrice: holding.purchasePrice,
          quantity: holding.quantity,
          cmp: marketData?.cmp ?? null,
          investment,
          presentValue,
          gainLoss,
          gainLossPercent,
          portfolioPercent: 0,
          peRatio: marketData?.peRatio ?? null,
          latestEarnings: marketData?.latestEarnings ?? null,
          lastUpdated: marketData?.lastUpdated ? new Date(marketData.lastUpdated) : new Date(),
        };
      });

      const totalInvestment = enrichedData.reduce((sum, row) => sum + row.investment, 0);

      // Calculate portfolio percentage for each stock
      enrichedData.forEach((row) => {
        row.portfolioPercent = totalInvestment > 0 ? (row.investment / totalInvestment) * 100 : 0;
      });
      const sectorSummaries = createSectorSummaries(enrichedData);

      // Partial aggregation - if some stocks have prices, show the total for those
      const totalPresentValue = enrichedData.reduce((sum, row) => {
        return sum + (row.presentValue ?? 0);
      }, 0);

      const hasSomePrices = enrichedData.some((row) => row.presentValue !== null);
      const finalPresentValue = hasSomePrices ? totalPresentValue : null;
      const totalGainLoss = finalPresentValue !== null ? finalPresentValue - totalInvestment : null;
      console.log(`[Stocks API] Total Investment: ₹${totalInvestment.toFixed(2)}`);
      console.log(`[Stocks API] Total Present Value: ${finalPresentValue ? `₹${finalPresentValue.toFixed(2)}` : 'null'}`);
      console.log(`[Stocks API] Total Gain/Loss: ${totalGainLoss ? `₹${totalGainLoss.toFixed(2)}` : 'null'}`);
      console.log(`[Stocks API] Stocks with prices: ${enrichedData.filter(r => r.cmp !== null).length}/${enrichedData.length}`);

      const apiResponse: PortfolioApiResponse = {
        success: true,
        data: enrichedData,
        sectorSummaries,
        totalInvestment,
        totalPresentValue: finalPresentValue,
        totalGainLoss,
        lastUpdated: new Date(),
      };

      console.log(`[Stocks API] Successfully enriched ${enrichedData.length} stocks`);

      return NextResponse.json(apiResponse);
    } catch (fetchError) {
      clearTimeout(timeoutId);

      if (fetchError instanceof Error && fetchError.name === 'AbortError') {
        console.error('[Stocks API] Request timeout');
        return NextResponse.json(
          {
            success: false,
            error: 'Request timeout - backend server not responding',
          },
          { status: 504 }
        );
      }

      throw fetchError;
    }
  } catch (error) {
    console.error('[Stocks API] Error:', error);

    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to fetch portfolio data',
      },
      { status: 500 }
    );
  }
}
