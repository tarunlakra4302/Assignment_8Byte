// Group stocks by sector and calculate totals

import { PortfolioRow, SectorSummary } from '@/types/portfolio';

export function createSectorSummaries(portfolioRows: PortfolioRow[]): SectorSummary[] {
  const sectorMap = new Map<string, PortfolioRow[]>();

  portfolioRows.forEach((row) => {
    if (!sectorMap.has(row.sector)) {
      sectorMap.set(row.sector, []);
    }
    sectorMap.get(row.sector)!.push(row);
  });

  const summaries: SectorSummary[] = [];

  sectorMap.forEach((stocks, sector) => {
    const totalInvestment = stocks.reduce((sum, s) => sum + s.investment, 0);

    const totalPresentValue = stocks.every((s) => s.presentValue !== null)
      ? stocks.reduce((sum, s) => sum + (s.presentValue || 0), 0)
      : null;

    const totalGainLoss =
      totalPresentValue !== null ? totalPresentValue - totalInvestment : null;

    const portfolioTotal = portfolioRows.reduce(
      (sum, row) => sum + row.investment,
      0
    );
    const portfolioPercent = (totalInvestment / portfolioTotal) * 100;

    summaries.push({
      sector,
      totalInvestment,
      totalPresentValue,
      totalGainLoss,
      portfolioPercent,
      stockCount: stocks.length,
    });
  });

  return summaries.sort((a, b) => b.totalInvestment - a.totalInvestment);
}
