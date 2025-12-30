// Load env vars first
import dotenv from 'dotenv';
dotenv.config();

import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import marketDataRoutes from './routes/marketData';

const PORT = process.env.PORT || 3001;
const NODE_ENV = process.env.NODE_ENV || 'development';
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:3000';

const app: Application = express();

// Security and parsing
app.use(helmet());
app.use(
  cors({
    origin: CORS_ORIGIN,
    credentials: true,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging
if (NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

app.use((req: Request, res: Response, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path} - ${res.statusCode} (${duration}ms)`);
  });
  next();
});

// Rate limits
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    success: false,
    error: {
      message: 'Too many requests from this IP, please try again later.',
      retryAfter: '15 minutes',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/api/market-data/health',
});


app.use(generalLimiter);

app.get('/', (_req: Request, res: Response) => {
  res.json({
    message: 'Portfolio Dashboard Backend API',
    version: '1.0.0',
    endpoints: {
      health: '/api/market-data/health',
      singleStock: '/api/market-data/single?symbol=RELIANCE&exchange=NSE',
      batchStocks: 'POST /api/market-data/batch',
    },
    documentation: 'See README.md for full API documentation',
  });
});

app.use('/api/market-data', marketDataRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(PORT, () => {
  console.log('╔════════════════════════════════════════════════╗');
  console.log('║     Portfolio Dashboard Backend API            ║');
  console.log('╚════════════════════════════════════════════════╝');
  console.log(`\nServer running on port ${PORT}`);
  console.log(`Environment: ${NODE_ENV}`);
  console.log(`CORS enabled for: ${CORS_ORIGIN}`);
  console.log(`\nEndpoints:`);
  console.log(`   - Health:       http://localhost:${PORT}/api/market-data/health`);
  console.log(`   - Single Stock: http://localhost:${PORT}/api/market-data/single?symbol=RELIANCE&exchange=NSE`);
  console.log(`   - Batch:        http://localhost:${PORT}/api/market-data/batch (POST)`);
  console.log(`\nRate Limits:`);
  console.log(`   - General API:  100 requests / 15 minutes`);
  console.log(`   - Batch:        10 requests / minute`);
  console.log(`\nReady to accept requests!\n`);
});

const gracefulShutdown = (signal: string) => {
  console.log(`\n${signal} signal received: closing HTTP server`);
  server.close(() => {
    console.log('HTTP server closed');
    console.log('Process terminated gracefully');
    process.exit(0);
  });

  setTimeout(() => {
    console.error('Forced shutdown: graceful shutdown timeout');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('uncaughtException', (error: Error) => {
  console.error('UNCAUGHT EXCEPTION! Shutting down...');
  console.error(error);
  process.exit(1);
});

process.on('unhandledRejection', (reason: any) => {
  console.error('UNHANDLED REJECTION! Shutting down...');
  console.error(reason);
  process.exit(1);
});

export default app;
