// Input validation for portfolio data

import { StaticStockData } from '@/types/portfolio';

export interface ValidationError {
  field: string;
  message: string;
  value: unknown;
}

export function validateStockData(stock: StaticStockData): ValidationError[] {
  const errors: ValidationError[] = [];

  if (typeof stock.purchasePrice !== 'number' || isNaN(stock.purchasePrice)) {
    errors.push({
      field: 'purchasePrice',
      message: `Purchase price must be a valid number for ${stock.stockName}`,
      value: stock.purchasePrice,
    });
  } else if (stock.purchasePrice <= 0) {
    errors.push({
      field: 'purchasePrice',
      message: `Purchase price must be positive for ${stock.stockName}`,
      value: stock.purchasePrice,
    });
  } else if (stock.purchasePrice > 1000000) {
    errors.push({
      field: 'purchasePrice',
      message: `Purchase price seems unrealistic for ${stock.stockName} (>₹10L)`,
      value: stock.purchasePrice,
    });
  }

  if (typeof stock.quantity !== 'number' || isNaN(stock.quantity)) {
    errors.push({
      field: 'quantity',
      message: `Quantity must be a valid number for ${stock.stockName}`,
      value: stock.quantity,
    });
  } else if (stock.quantity < 0) {
    errors.push({
      field: 'quantity',
      message: `Quantity cannot be negative for ${stock.stockName}`,
      value: stock.quantity,
    });
  } else if (!Number.isInteger(stock.quantity)) {
    errors.push({
      field: 'quantity',
      message: `Quantity must be an integer for ${stock.stockName}`,
      value: stock.quantity,
    });
  }

  if (!stock.stockName || stock.stockName.trim() === '') {
    errors.push({
      field: 'stockName',
      message: 'Stock name cannot be empty',
      value: stock.stockName,
    });
  }

  if (!stock.symbol || stock.symbol.trim() === '') {
    errors.push({
      field: 'symbol',
      message: `Symbol cannot be empty for ${stock.stockName}`,
      value: stock.symbol,
    });
  } else if (!/^[A-Z0-9]+$/.test(stock.symbol)) {
    errors.push({
      field: 'symbol',
      message: `Symbol must contain only uppercase letters and numbers for ${stock.stockName}`,
      value: stock.symbol,
    });
  }

  if (stock.exchange !== 'NSE' && stock.exchange !== 'BSE') {
    errors.push({
      field: 'exchange',
      message: `Exchange must be NSE or BSE for ${stock.stockName}`,
      value: stock.exchange,
    });
  }

  if (!stock.sector || stock.sector.trim() === '') {
    errors.push({
      field: 'sector',
      message: `Sector cannot be empty for ${stock.stockName}`,
      value: stock.sector,
    });
  }

  return errors;
}

export function validatePortfolioData(stocks: StaticStockData[]): {
  isValid: boolean;
  errors: ValidationError[];
} {
  const allErrors: ValidationError[] = [];

  stocks.forEach((stock) => {
    const errors = validateStockData(stock);
    allErrors.push(...errors);
  });

  return {
    isValid: allErrors.length === 0,
    errors: allErrors,
  };
}
