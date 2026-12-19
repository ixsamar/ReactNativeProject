import { Position, PriceAlert, StockQuote } from '../types/market';

export interface PositionMetrics {
  symbol: string;
  shares: number;
  avgCost: number;
  currentPrice: number;
  marketValue: number;
  costBasis: number;
  unrealizedPnl: number;
  unrealizedPnlPct: number;
}

export interface PortfolioTotals {
  cashBalance: number;
  investedValue: number;
  costBasis: number;
  totalEquity: number;
  unrealizedPnl: number;
  unrealizedPnlPct: number;
}

export const evaluateTriggeredAlerts = (
  alerts: PriceAlert[],
  updatedPrices: Record<string, number>,
  timestamp: number,
): { nextAlerts: PriceAlert[]; triggered: PriceAlert[] } => {
  const triggered: PriceAlert[] = [];

  const nextAlerts = alerts.map(alert => {
    if (alert.triggeredAt !== null) {
      return alert;
    }
    const price = updatedPrices[alert.symbol];
    if (price === undefined) {
      return alert;
    }
    const hit =
      alert.direction === 'above'
        ? price >= alert.targetPrice
        : price <= alert.targetPrice;

    if (!hit) {
      return alert;
    }

    const next = { ...alert, triggeredAt: timestamp };
    triggered.push(next);
    return next;
  });

  return { nextAlerts, triggered };
};

export const calculatePositionMetrics = (
  position: Position,
  quote: StockQuote | undefined,
): PositionMetrics | null => {
  if (!quote || position.shares <= 0) {
    return null;
  }

  const marketValue = position.shares * quote.price;
  const costBasis = position.shares * position.avgCost;
  const unrealizedPnl = marketValue - costBasis;
  const unrealizedPnlPct = costBasis > 0 ? (unrealizedPnl / costBasis) * 100 : 0;

  return {
    symbol: position.symbol,
    shares: position.shares,
    avgCost: position.avgCost,
    currentPrice: quote.price,
    marketValue,
    costBasis,
    unrealizedPnl,
    unrealizedPnlPct,
  };
};

export const calculatePortfolioTotals = (
  cashBalance: number,
  positions: Record<string, Position>,
  stocks: Record<string, StockQuote>,
): PortfolioTotals => {
  let investedValue = 0;
  let costBasis = 0;

  for (const symbol of Object.keys(positions)) {
    const metrics = calculatePositionMetrics(positions[symbol], stocks[symbol]);
    if (!metrics) {
      continue;
    }
    investedValue += metrics.marketValue;
    costBasis += metrics.costBasis;
  }

  const unrealizedPnl = investedValue - costBasis;
  const unrealizedPnlPct = costBasis > 0 ? (unrealizedPnl / costBasis) * 100 : 0;

  return {
    cashBalance,
    investedValue,
    costBasis,
    totalEquity: cashBalance + investedValue,
    unrealizedPnl,
    unrealizedPnlPct,
  };
};
