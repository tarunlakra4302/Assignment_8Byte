# Portfolio Dashboard

Real-time stock portfolio tracker with live NSE/BSE market data.

## Features

- Live price updates (auto-refresh every 15s)
- Sector grouping with aggregated totals
- P/E ratios and latest earnings data
- Color-coded gain/loss indicators
- Sortable columns with TanStack Table
- Responsive design

## Tech Stack

**Frontend**: Next.js 14, TypeScript, React 18, TanStack Table v8, Tailwind CSS
**Backend**: Express, TypeScript, Axios, Cheerio, Helmet, Rate Limiting

## Architecture

```
Frontend (Next.js) → Next.js API Route → Express Backend → Yahoo/Google Finance
                     ↓                   ↓
              usePortfolio Hook    Cache Layer (15s TTL)
```

**Key patterns:**
- Backend for Frontend (BFF) - Express handles scraping, Next.js orchestrates
- In-memory caching with 15s TTL to prevent rate limiting
- Graceful degradation - shows stale data if refresh fails
- Headless UI - TanStack Table for logic, Tailwind for styling

## Setup

### Prerequisites
- Node.js >= 18.0.0
- npm >= 9.0.0

### Installation & Running

**Backend (port 3001):**
```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

**Frontend (port 3000):**
```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000

## Configuration

### Mock Mode (Recommended for Demos)

Enable mock mode to avoid Google Finance scraping failures:

```bash
# In backend/.env
MOCK_GOOGLE_FINANCE=true
```

Mock mode generates realistic P/E ratios and earnings data while still fetching live prices from Yahoo Finance. This ensures stable demos without CAPTCHA or bot detection issues.

## Project Structure

```
8byte/
├── backend/              # Express API server
│   ├── src/
│   │   ├── services/     # Yahoo/Google scrapers, cache
│   │   ├── routes/       # API endpoints
│   │   ├── middleware/   # Error handling
│   │   └── server.ts     # Main entry point
│   └── package.json
│
├── frontend/             # Next.js application
│   ├── app/
│   │   ├── api/stocks/   # Next.js API route (orchestration)
│   │   └── page.tsx      # Main dashboard
│   ├── components/       # React components
│   ├── lib/
│   │   ├── hooks/        # usePortfolioData hook
│   │   └── utils/        # Validation, error tracking
│   └── package.json
│
└── README.md
```

## API Endpoints

### Backend (Express - Port 3001)

- `GET /api/market-data/health` - Health check
- `GET /api/market-data/single?symbol=RELIANCE&exchange=NSE` - Single stock
- `POST /api/market-data/batch` - Batch fetch (multiple stocks)

### Rate Limits
- General API: 100 requests / 15 minutes
- Batch endpoint: 10 requests / minute

## Data Sources

- **Prices**: Yahoo Finance unofficial JSON API
- **Fundamentals**: Google Finance web scraping (with mock fallback)
- **Cache**: In-memory Map with 15s TTL

## Production Considerations

This demo uses web scraping for market data. Production deployments would need:
- Licensed data providers (Alpha Vantage, IEX Cloud)
- PostgreSQL database for portfolio storage
- Redis for shared caching across instances
- WebSocket connections for live price feeds
- User authentication and session management
- Error tracking and performance monitoring

## Disclaimer

Educational project using unofficial Yahoo/Google Finance scraping. Not intended for production use. For real applications, use official financial data APIs.

---

**Built with Next.js and Express** | **Last Updated: December 2024**
