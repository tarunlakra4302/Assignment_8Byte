import { Router, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import {
  fetchStockPrice,
  fetchMultipleStockPrices,
  formatYahooSymbol,
} from '../services/yahooScraper';
import {
  fetchStockFundamentals,
  fetchMultipleStockFundamentals,
  formatGoogleSymbol,
} from '../services/googleScraper';

const router = Router();

const batchLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: {
    success: false,
    error: {
      message: 'Too many batch requests. Batch endpoints are limited to 10 requests per minute.',
      retryAfter: '1 minute',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
});

interface StockRequest {
  symbol: string;
  exchange: 'NSE' | 'BSE';
}

interface EnrichedStockData {
  symbol: string;
  exchange: 'NSE' | 'BSE';
  cmp: number | null;
  currency: string;
  peRatio: number | null;
  latestEarnings: string | null;
  lastUpdated: Date;
  sources: {
    price: 'yahoo_finance';
    fundamentals: 'google_finance';
  };
  errors?: {
    price?: string;
    fundamentals?: string;
  };
}

router.get(
  '/single',
  asyncHandler(async (req: Request, res: Response) => {
    const { symbol, exchange } = req.query;

    if (!symbol || typeof symbol !== 'string') {
      throw new AppError('Symbol is required and must be a string', 400);
    }

    if (!exchange || (exchange !== 'NSE' && exchange !== 'BSE')) {
      throw new AppError('Exchange must be either NSE or BSE', 400);
    }

    console.log(`[Market Data API] Fetching data for ${symbol}:${exchange}`);

    const yahooSymbol = formatYahooSymbol(symbol, exchange as 'NSE' | 'BSE');
    const googleSymbol = formatGoogleSymbol(symbol, exchange as 'NSE' | 'BSE');

    const [priceData, fundamentalsData] = await Promise.all([
      fetchStockPrice(yahooSymbol),
      fetchStockFundamentals(googleSymbol),
    ]);

    const enrichedData: EnrichedStockData = {
      symbol,
      exchange: exchange as 'NSE' | 'BSE',
      cmp: priceData.cmp,
      currency: priceData.currency,
      peRatio: fundamentalsData.peRatio,
      latestEarnings: fundamentalsData.latestEarnings,
      lastUpdated: new Date(),
      sources: {
        price: 'yahoo_finance',
        fundamentals: 'google_finance',
      },
    };

    if (priceData.error || fundamentalsData.error) {
      enrichedData.errors = {
        ...(priceData.error && { price: priceData.error }),
        ...(fundamentalsData.error && { fundamentals: fundamentalsData.error }),
      };
    }

    res.json({
      success: true,
      data: enrichedData,
    });
  })
);

router.post(
  '/batch',
  batchLimiter,
  asyncHandler(async (req: Request, res: Response) => {
    const { stocks } = req.body;

    if (!Array.isArray(stocks) || stocks.length === 0) {
      throw new AppError('Request body must contain a non-empty stocks array', 400);
    }

    if (stocks.length > 50) {
      throw new AppError('Maximum 50 stocks per batch request', 400);
    }

    for (const stock of stocks) {
      if (!stock.symbol || typeof stock.symbol !== 'string') {
        throw new AppError('Each stock must have a valid symbol', 400);
      }
      if (stock.exchange !== 'NSE' && stock.exchange !== 'BSE') {
        throw new AppError('Each stock must have exchange as NSE or BSE', 400);
      }
    }

    console.log(`[Market Data API] Batch fetch for ${stocks.length} stocks`);

    const yahooSymbols = stocks.map((s: StockRequest) =>
      formatYahooSymbol(s.symbol, s.exchange)
    );
    const googleSymbols = stocks.map((s: StockRequest) =>
      formatGoogleSymbol(s.symbol, s.exchange)
    );

    const [priceDataArray, fundamentalsDataArray] = await Promise.all([
      fetchMultipleStockPrices(yahooSymbols),
      fetchMultipleStockFundamentals(googleSymbols, 500),
    ]);

    const enrichedData: EnrichedStockData[] = stocks.map((stock: StockRequest, index: number) => {
      const priceData = priceDataArray[index] || {
        cmp: null,
        currency: 'INR',
        symbol: '',
        lastUpdated: new Date(),
        source: 'yahoo_finance' as const,
        error: 'No price data available',
      };
      const fundamentalsData = fundamentalsDataArray[index] || {
        peRatio: null,
        latestEarnings: null,
        error: 'No fundamentals data available',
      };

      return {
        symbol: stock.symbol,
        exchange: stock.exchange,
        cmp: priceData.cmp,
        currency: priceData.currency,
        peRatio: fundamentalsData.peRatio,
        latestEarnings: fundamentalsData.latestEarnings,
        lastUpdated: new Date(),
        sources: {
          price: 'yahoo_finance',
          fundamentals: 'google_finance',
        },
        ...(priceData.error || fundamentalsData.error
          ? {
              errors: {
                ...(priceData.error && { price: priceData.error }),
                ...(fundamentalsData.error && { fundamentals: fundamentalsData.error }),
              },
            }
          : {}),
      };
    });

    res.json({
      success: true,
      data: enrichedData,
      count: enrichedData.length,
    });
  })
);

router.get('/health', (_req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Market Data API is running',
    timestamp: new Date(),
    cache: {
      status: 'operational',
    },
  });
});

export default router;
