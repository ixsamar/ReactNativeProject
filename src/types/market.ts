export type Timeframe = '1D' | '1W' | '1M' | '3M' | '1Y' | 'ALL';

export type ConnectionStatus =
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected';

export type TickDirection = 'up' | 'down' | 'flat';

export type SortOption = 'symbol' | 'price' | 'changePct' | 'volume';

export type MarketFilter = 'all' | 'gainers' | 'losers' | 'watchlist';

export type OrderSide = 'buy' | 'sell';

export type AlertDirection = 'above' | 'below';

export interface StockProfile {
  symbol: string;
  name: string;
  exchange: string;
  sector: string;
  badgeColor: string;
  description: string;
  marketCap: number;
  peRatio: number | null;
  week52High: number;
  week52Low: number;
  basePrice: number;
  previousClose: number;
  volatility: number;
  avgVolume: number;
}

export interface StockQuote extends StockProfile {
  price: number;
  open: number;
  dayHigh: number;
  dayLow: number;
  change: number;
  changePct: number;
  volume: number;
  sparkline: number[];
  updatedAt: number;
}

export interface PriceTick {
  symbol: string;
  price: number;
  volumeDelta: number;
  timestamp: number;
}

export interface PricePoint {
  timestamp: number;
  value: number;
}

export interface Position {
  symbol: string;
  shares: number;
  avgCost: number;
}

export interface TradeOrder {
  id: string;
  symbol: string;
  side: OrderSide;
  shares: number;
  price: number;
  total: number;
  timestamp: number;
}

export interface PriceAlert {
  id: string;
  symbol: string;
  direction: AlertDirection;
  targetPrice: number;
  createdAt: number;
  triggeredAt: number | null;
}

export interface ToastMessage {
  id: string;
  title: string;
  subtitle: string;
  tone: 'gain' | 'loss' | 'alert';
  symbol?: string;
}

export interface OrderResult {
  ok: boolean;
  error?: string;
}

export interface MarketTransport {
  connect(): void;
  disconnect(): void;
  subscribe(symbols: string[]): void;
  unsubscribe(symbols: string[]): void;
  onTick(listener: (ticks: PriceTick[]) => void): () => void;
  onStatus(listener: (status: ConnectionStatus) => void): () => void;
}
