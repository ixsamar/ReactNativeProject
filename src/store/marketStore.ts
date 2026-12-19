import { create } from 'zustand';
import { createInitialQuotes, SEED_STOCKS } from '../data/stocks';
import { watchlistStorage } from '../services/watchlistStorage';
import {
  AlertDirection,
  ConnectionStatus,
  MarketFilter,
  OrderResult,
  OrderSide,
  Position,
  PriceAlert,
  PriceTick,
  SortOption,
  StockQuote,
  TickDirection,
  ToastMessage,
  TradeOrder,
} from '../types/market';
import { evaluateTriggeredAlerts } from '../utils/alerts';
import { formatPrice } from '../utils/formatters';

const MAX_SPARKLINE_POINTS = 28;
const MAX_ORDER_HISTORY = 30;
export const STARTING_CASH_BALANCE = 1_000_000;

const buildWatchlistMap = (symbols: string[]): Record<string, boolean> => {
  const map: Record<string, boolean> = {};
  for (const symbol of symbols) {
    map[symbol] = true;
  }
  return map;
};

let seq = 1;
const nextId = (prefix: string) => `${prefix}-${Date.now()}-${seq++}`;

const createInitialPositions = (): Record<string, Position> => ({
  RELIANCE: { symbol: 'RELIANCE', shares: 40, avgCost: 1218.4 },
  TCS: { symbol: 'TCS', shares: 18, avgCost: 3945.0 },
});

const createInitialAlerts = (): PriceAlert[] => [
  {
    id: 'alert-seed-reliance',
    symbol: 'RELIANCE',
    direction: 'above',
    targetPrice: 1290,
    createdAt: Date.now() - 3600 * 1000,
    triggeredAt: null,
  },
];

export interface MarketState {
  stocks: Record<string, StockQuote>;
  stockOrder: string[];
  watchlist: Record<string, boolean>;
  tickDirections: Record<string, TickDirection>;
  connectionStatus: ConnectionStatus;
  feedPaused: boolean;
  lastUpdatedAt: number | null;
  searchQuery: string;
  activeFilter: MarketFilter;
  sortBy: SortOption;

  cashBalance: number;
  positions: Record<string, Position>;
  orders: TradeOrder[];
  alerts: PriceAlert[];
  toast: ToastMessage | null;

  applyTicks: (ticks: PriceTick[]) => void;
  toggleWatchlist: (symbol: string) => void;
  setConnectionStatus: (status: ConnectionStatus) => void;
  setFeedPaused: (paused: boolean) => void;
  setSearchQuery: (query: string) => void;
  setActiveFilter: (filter: MarketFilter) => void;
  setSortBy: (sort: SortOption) => void;

  placeOrder: (symbol: string, side: OrderSide, shares: number) => OrderResult;
  createAlert: (
    symbol: string,
    direction: AlertDirection,
    targetPrice: number,
  ) => OrderResult;
  removeAlert: (alertId: string) => void;
  clearTriggeredAlerts: () => void;
  dismissToast: () => void;

  resetMarket: () => void;
}

const initialSymbols = SEED_STOCKS.map(stock => stock.symbol);

export const useMarketStore = create<MarketState>((set, get) => ({
  stocks: createInitialQuotes(),
  stockOrder: initialSymbols,
  watchlist: buildWatchlistMap(watchlistStorage.load()),
  tickDirections: {},
  connectionStatus: 'disconnected',
  feedPaused: false,
  lastUpdatedAt: null,
  searchQuery: '',
  activeFilter: 'all',
  sortBy: 'symbol',

  cashBalance: STARTING_CASH_BALANCE,
  positions: createInitialPositions(),
  orders: [],
  alerts: createInitialAlerts(),
  toast: null,

  applyTicks: ticks => {
    if (ticks.length === 0) {
      return;
    }

    set(state => {
      let changed = false;
      const nextStocks = { ...state.stocks };
      const nextDirections = { ...state.tickDirections };
      const updatedPrices: Record<string, number> = {};
      let latestTimestamp = state.lastUpdatedAt ?? 0;

      for (const tick of ticks) {
        const existing = state.stocks[tick.symbol];
        if (!existing) {
          continue;
        }

        const direction: TickDirection =
          tick.price > existing.price
            ? 'up'
            : tick.price < existing.price
              ? 'down'
              : 'flat';

        const change = tick.price - existing.previousClose;
        const changePct =
          existing.previousClose > 0
            ? (change / existing.previousClose) * 100
            : 0;

        const nextSparkline =
          existing.sparkline.length >= MAX_SPARKLINE_POINTS
            ? [...existing.sparkline.slice(1), tick.price]
            : [...existing.sparkline, tick.price];

        nextStocks[tick.symbol] = {
          ...existing,
          price: tick.price,
          dayHigh: Math.max(existing.dayHigh, tick.price),
          dayLow: Math.min(existing.dayLow, tick.price),
          change: Number(change.toFixed(2)),
          changePct: Number(changePct.toFixed(2)),
          volume: existing.volume + tick.volumeDelta,
          sparkline: nextSparkline,
          updatedAt: tick.timestamp,
        };

        nextDirections[tick.symbol] = direction;
        updatedPrices[tick.symbol] = tick.price;
        if (tick.timestamp > latestTimestamp) {
          latestTimestamp = tick.timestamp;
        }
        changed = true;
      }

      if (!changed) {
        return state;
      }

      const { nextAlerts, triggered } = evaluateTriggeredAlerts(
        state.alerts,
        updatedPrices,
        latestTimestamp,
      );

      let nextToast = state.toast;
      if (triggered.length > 0) {
        const first = triggered[0];
        const hitPrice = updatedPrices[first.symbol] ?? first.targetPrice;
        nextToast = {
          id: nextId('toast'),
          title: `${first.symbol} alert triggered`,
          subtitle: `Moved ${first.direction} ${formatPrice(first.targetPrice)} (now ${formatPrice(hitPrice)})`,
          tone: 'alert',
          symbol: first.symbol,
        };
      }

      return {
        stocks: nextStocks,
        tickDirections: nextDirections,
        lastUpdatedAt: latestTimestamp,
        alerts: triggered.length > 0 ? nextAlerts : state.alerts,
        toast: nextToast,
      };
    });
  },

  toggleWatchlist: symbol => {
    set(state => {
      const nextWatchlist = { ...state.watchlist };
      if (nextWatchlist[symbol]) {
        delete nextWatchlist[symbol];
      } else {
        nextWatchlist[symbol] = true;
      }
      watchlistStorage.save(Object.keys(nextWatchlist));
      return { watchlist: nextWatchlist };
    });
  },

  setConnectionStatus: connectionStatus => set({ connectionStatus }),

  setFeedPaused: feedPaused => set({ feedPaused }),

  setSearchQuery: searchQuery => set({ searchQuery }),

  setActiveFilter: activeFilter => set({ activeFilter }),

  setSortBy: sortBy => set({ sortBy }),

  placeOrder: (symbol, side, rawShares) => {
    const shares = Math.floor(rawShares);
    if (!Number.isFinite(shares) || shares <= 0) {
      return { ok: false, error: 'Enter at least 1 share.' };
    }

    const state = get();
    const quote = state.stocks[symbol];
    if (!quote) {
      return { ok: false, error: 'Stock quote unavailable.' };
    }

    const total = Number((quote.price * shares).toFixed(2));
    const currentPosition = state.positions[symbol];

    if (side === 'buy') {
      if (total > state.cashBalance) {
        return {
          ok: false,
          error: `Insufficient buying power (${formatPrice(state.cashBalance)} available).`,
        };
      }

      const prevShares = currentPosition?.shares ?? 0;
      const prevCost = currentPosition
        ? currentPosition.shares * currentPosition.avgCost
        : 0;
      const nextShares = prevShares + shares;
      const nextAvgCost = Number(((prevCost + total) / nextShares).toFixed(2));

      const order: TradeOrder = {
        id: nextId('ord'),
        symbol,
        side,
        shares,
        price: quote.price,
        total,
        timestamp: Date.now(),
      };

      set({
        cashBalance: Number((state.cashBalance - total).toFixed(2)),
        positions: {
          ...state.positions,
          [symbol]: { symbol, shares: nextShares, avgCost: nextAvgCost },
        },
        orders: [order, ...state.orders].slice(0, MAX_ORDER_HISTORY),
        toast: {
          id: nextId('toast'),
          title: `Bought ${shares} ${symbol}`,
          subtitle: `Filled at ${formatPrice(quote.price)} · Total ${formatPrice(total)}`,
          tone: 'gain',
          symbol,
        },
      });

      return { ok: true };
    }

    if (!currentPosition || currentPosition.shares < shares) {
      const owned = currentPosition?.shares ?? 0;
      return {
        ok: false,
        error: `Not enough shares to sell (${owned} owned).`,
      };
    }

    const nextPositions = { ...state.positions };
    const remaining = currentPosition.shares - shares;
    if (remaining === 0) {
      delete nextPositions[symbol];
    } else {
      nextPositions[symbol] = {
        ...currentPosition,
        shares: remaining,
      };
    }

    const order: TradeOrder = {
      id: nextId('ord'),
      symbol,
      side,
      shares,
      price: quote.price,
      total,
      timestamp: Date.now(),
    };

    set({
      cashBalance: Number((state.cashBalance + total).toFixed(2)),
      positions: nextPositions,
      orders: [order, ...state.orders].slice(0, MAX_ORDER_HISTORY),
      toast: {
        id: nextId('toast'),
        title: `Sold ${shares} ${symbol}`,
        subtitle: `Filled at ${formatPrice(quote.price)} · Credit ${formatPrice(total)}`,
        tone: 'loss',
        symbol,
      },
    });

    return { ok: true };
  },

  createAlert: (symbol, direction, targetPrice) => {
    if (!Number.isFinite(targetPrice) || targetPrice <= 0) {
      return { ok: false, error: 'Enter a valid target price.' };
    }

    const alert: PriceAlert = {
      id: nextId('alert'),
      symbol,
      direction,
      targetPrice: Number(targetPrice.toFixed(2)),
      createdAt: Date.now(),
      triggeredAt: null,
    };

    set(state => ({
      alerts: [alert, ...state.alerts],
      toast: {
        id: nextId('toast'),
        title: `Alert armed for ${symbol}`,
        subtitle: `Notify when ${direction} ${formatPrice(alert.targetPrice)}`,
        tone: 'alert',
        symbol,
      },
    }));

    return { ok: true };
  },

  removeAlert: alertId =>
    set(state => ({
      alerts: state.alerts.filter(alert => alert.id !== alertId),
    })),

  clearTriggeredAlerts: () =>
    set(state => ({
      alerts: state.alerts.filter(alert => alert.triggeredAt === null),
    })),

  dismissToast: () => set({ toast: null }),

  resetMarket: () =>
    set({
      stocks: createInitialQuotes(),
      stockOrder: initialSymbols,
      watchlist: buildWatchlistMap(watchlistStorage.load()),
      tickDirections: {},
      connectionStatus: 'disconnected',
      feedPaused: false,
      lastUpdatedAt: null,
      searchQuery: '',
      activeFilter: 'all',
      sortBy: 'symbol',
      cashBalance: STARTING_CASH_BALANCE,
      positions: createInitialPositions(),
      orders: [],
      alerts: createInitialAlerts(),
      toast: null,
    }),
}));

export const filterAndSortSymbols = (
  stockOrder: string[],
  stocks: Record<string, StockQuote>,
  watchlist: Record<string, boolean>,
  searchQuery: string,
  filter: MarketFilter,
  sortBy: SortOption,
): string[] => {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filtered = stockOrder.filter(symbol => {
    const stock = stocks[symbol];
    if (!stock) {
      return false;
    }
    if (filter === 'gainers' && stock.change < 0) {
      return false;
    }
    if (filter === 'losers' && stock.change >= 0) {
      return false;
    }
    if (filter === 'watchlist' && !watchlist[symbol]) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      stock.symbol.toLowerCase().includes(normalizedQuery) ||
      stock.name.toLowerCase().includes(normalizedQuery) ||
      stock.sector.toLowerCase().includes(normalizedQuery)
    );
  });

  return [...filtered].sort((a, b) => {
    const stockA = stocks[a];
    const stockB = stocks[b];
    if (!stockA || !stockB) {
      return 0;
    }
    switch (sortBy) {
      case 'price':
        return stockB.price - stockA.price;
      case 'changePct':
        return stockB.changePct - stockA.changePct;
      case 'volume':
        return stockB.volume - stockA.volume;
      case 'symbol':
      default:
        return stockA.symbol.localeCompare(stockB.symbol);
    }
  });
};
