// Static portfolio data - in production this would come from a database

import { StaticStockData } from '@/types/portfolio';

// Sample portfolio holdings across different sectors
export const PORTFOLIO_HOLDINGS: StaticStockData[] = [
  // Energy
  {
    id: 'reliance-nse',
    stockName: 'Reliance Industries',
    symbol: 'RELIANCE',
    exchange: 'NSE',
    purchasePrice: 2300.50,
    quantity: 10,
    sector: 'Energy',
  },
  {
    id: 'ongc-nse',
    stockName: 'Oil & Natural Gas Corporation',
    symbol: 'ONGC',
    exchange: 'NSE',
    purchasePrice: 180.75,
    quantity: 50,
    sector: 'Energy',
  },
  {
    id: 'bpcl-nse',
    stockName: 'Bharat Petroleum',
    symbol: 'BPCL',
    exchange: 'NSE',
    purchasePrice: 375.20,
    quantity: 25,
    sector: 'Energy',
  },

  // IT
  {
    id: 'tcs-nse',
    stockName: 'Tata Consultancy Services',
    symbol: 'TCS',
    exchange: 'NSE',
    purchasePrice: 3500.00,
    quantity: 5,
    sector: 'IT',
  },
  {
    id: 'infy-nse',
    stockName: 'Infosys',
    symbol: 'INFY',
    exchange: 'NSE',
    purchasePrice: 1450.25,
    quantity: 15,
    sector: 'IT',
  },
  {
    id: 'wipro-nse',
    stockName: 'Wipro',
    symbol: 'WIPRO',
    exchange: 'NSE',
    purchasePrice: 420.50,
    quantity: 30,
    sector: 'IT',
  },
  {
    id: 'hcltech-nse',
    stockName: 'HCL Technologies',
    symbol: 'HCLTECH',
    exchange: 'NSE',
    purchasePrice: 1180.00,
    quantity: 10,
    sector: 'IT',
  },

  // Banking
  {
    id: 'hdfcbank-nse',
    stockName: 'HDFC Bank',
    symbol: 'HDFCBANK',
    exchange: 'NSE',
    purchasePrice: 1650.75,
    quantity: 20,
    sector: 'Banking',
  },
  {
    id: 'icicibank-nse',
    stockName: 'ICICI Bank',
    symbol: 'ICICIBANK',
    exchange: 'NSE',
    purchasePrice: 950.00,
    quantity: 25,
    sector: 'Banking',
  },
  {
    id: 'sbin-nse',
    stockName: 'State Bank of India',
    symbol: 'SBIN',
    exchange: 'NSE',
    purchasePrice: 580.25,
    quantity: 40,
    sector: 'Banking',
  },
  {
    id: 'axisbank-nse',
    stockName: 'Axis Bank',
    symbol: 'AXISBANK',
    exchange: 'NSE',
    purchasePrice: 1020.50,
    quantity: 15,
    sector: 'Banking',
  },

  // Automobile
  {
    id: 'tatamotors-nse',
    stockName: 'Tata Motors',
    symbol: 'TATAMOTORS',
    exchange: 'NSE',
    purchasePrice: 620.00,
    quantity: 30,
    sector: 'Automobile',
  },
  {
    id: 'maruti-nse',
    stockName: 'Maruti Suzuki',
    symbol: 'MARUTI',
    exchange: 'NSE',
    purchasePrice: 9800.00,
    quantity: 2,
    sector: 'Automobile',
  },
  {
    id: 'bharatforg-nse',
    stockName: 'Bharat Forge',
    symbol: 'BHARATFORG',
    exchange: 'NSE',
    purchasePrice: 1150.00,
    quantity: 12,
    sector: 'Manufacturing',
  },

  // Pharma
  {
    id: 'sunpharma-nse',
    stockName: 'Sun Pharmaceutical',
    symbol: 'SUNPHARMA',
    exchange: 'NSE',
    purchasePrice: 1080.50,
    quantity: 18,
    sector: 'Pharma',
  },
  {
    id: 'drreddy-nse',
    stockName: "Dr. Reddy's Laboratories",
    symbol: 'DRREDDY',
    exchange: 'NSE',
    purchasePrice: 5200.00,
    quantity: 4,
    sector: 'Pharma',
  },
  {
    id: 'cipla-nse',
    stockName: 'Cipla',
    symbol: 'CIPLA',
    exchange: 'NSE',
    purchasePrice: 1280.75,
    quantity: 15,
    sector: 'Pharma',
  },

  // FMCG
  {
    id: 'hindunilvr-nse',
    stockName: 'Hindustan Unilever',
    symbol: 'HINDUNILVR',
    exchange: 'NSE',
    purchasePrice: 2450.00,
    quantity: 8,
    sector: 'FMCG',
  },
  {
    id: 'itc-nse',
    stockName: 'ITC Limited',
    symbol: 'ITC',
    exchange: 'NSE',
    purchasePrice: 420.25,
    quantity: 50,
    sector: 'FMCG',
  },

  // Telecom
  {
    id: 'bhartiartl-nse',
    stockName: 'Bharti Airtel',
    symbol: 'BHARTIARTL',
    exchange: 'NSE',
    purchasePrice: 880.00,
    quantity: 22,
    sector: 'Telecom',
  },
];

export function getUniqueSectors(): string[] {
  const sectors = PORTFOLIO_HOLDINGS.map((stock) => stock.sector);
  return Array.from(new Set(sectors)).sort();
}

export function getStocksBySector(sector: string): StaticStockData[] {
  return PORTFOLIO_HOLDINGS.filter((stock) => stock.sector === sector);
}

export function getTotalStocks(): number {
  return PORTFOLIO_HOLDINGS.length;
}

export function calculateTotalInvestment(): number {
  return PORTFOLIO_HOLDINGS.reduce((total, stock) => {
    return total + stock.purchasePrice * stock.quantity;
  }, 0);
}

export function getPortfolioSummary() {
  return {
    totalStocks: getTotalStocks(),
    totalSectors: getUniqueSectors().length,
    totalInvestment: calculateTotalInvestment(),
    sectors: getUniqueSectors(),
  };
}

export default PORTFOLIO_HOLDINGS;
