import { useMemo } from 'react';
import { generateHistoricalSeries, SEED_STOCKS } from '../data/stocks';
import { PricePoint, Timeframe } from '../types/market';

const profileBySymbol = new Map(SEED_STOCKS.map(item => [item.symbol, item]));

export const useHistoricalSeries = (
  symbol: string,
  timeframe: Timeframe,
  livePrice: number | undefined,
  updatedAt: number | undefined,
): PricePoint[] => {
  const baseSeries = useMemo(() => {
    const profile = profileBySymbol.get(symbol);
    if (!profile) {
      return [];
    }
    return generateHistoricalSeries(profile, timeframe, profile.basePrice);
  }, [symbol, timeframe]);

  return useMemo(() => {
    if (baseSeries.length === 0 || livePrice === undefined) {
      return baseSeries;
    }
    const lastIndex = baseSeries.length - 1;
    const next = baseSeries.slice(0, lastIndex);
    next.push({
      timestamp: updatedAt ?? baseSeries[lastIndex].timestamp,
      value: livePrice,
    });
    return next;
  }, [baseSeries, livePrice, updatedAt]);
};
