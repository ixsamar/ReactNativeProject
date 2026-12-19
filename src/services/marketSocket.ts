import { SEED_STOCKS } from '../data/stocks';
import {
  ConnectionStatus,
  MarketTransport,
  PriceTick,
  StockProfile,
} from '../types/market';

type TickListener = (ticks: PriceTick[]) => void;
type StatusListener = (status: ConnectionStatus) => void;

export interface MockSocketOptions {
  profiles?: StockProfile[];
  tickIntervalMs?: number;
  connectDelayMs?: number;
  maxBatchSize?: number;
}

export class MockMarketSocket implements MarketTransport {
  private readonly profiles = new Map<string, StockProfile>();
  private readonly prices = new Map<string, number>();
  private readonly subscribed = new Set<string>();
  private readonly tickListeners = new Set<TickListener>();
  private readonly statusListeners = new Set<StatusListener>();

  private readonly tickIntervalMs: number;
  private readonly connectDelayMs: number;
  private readonly maxBatchSize: number;

  private status: ConnectionStatus = 'disconnected';
  private connectTimer: ReturnType<typeof setTimeout> | null = null;
  private tickTimer: ReturnType<typeof setInterval> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempt = 0;

  constructor(options: MockSocketOptions = {}) {
    const profiles = options.profiles ?? SEED_STOCKS;
    this.tickIntervalMs = options.tickIntervalMs ?? 1200;
    this.connectDelayMs = options.connectDelayMs ?? 450;
    this.maxBatchSize = options.maxBatchSize ?? 4;

    for (const profile of profiles) {
      this.profiles.set(profile.symbol, profile);
      this.prices.set(profile.symbol, profile.basePrice);
    }
  }

  connect(): void {
    if (this.status === 'connected' || this.status === 'connecting') {
      return;
    }

    this.clearTimers();
    this.emitStatus(this.reconnectAttempt > 0 ? 'reconnecting' : 'connecting');

    this.connectTimer = setTimeout(() => {
      this.reconnectAttempt = 0;
      this.emitStatus('connected');
      this.startStream();
    }, this.connectDelayMs);
  }

  disconnect(): void {
    this.clearTimers();
    this.reconnectAttempt = 0;
    this.emitStatus('disconnected');
  }

  subscribe(symbols: string[]): void {
    for (const symbol of symbols) {
      if (this.profiles.has(symbol)) {
        this.subscribed.add(symbol);
      }
    }
  }

  unsubscribe(symbols: string[]): void {
    for (const symbol of symbols) {
      this.subscribed.delete(symbol);
    }
  }

  onTick(listener: TickListener): () => void {
    this.tickListeners.add(listener);
    return () => {
      this.tickListeners.delete(listener);
    };
  }

  onStatus(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    listener(this.status);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  simulateDrop(): void {
    if (this.status !== 'connected') {
      return;
    }
    this.clearTimers();
    this.reconnectAttempt += 1;
    const delay = Math.min(800 * Math.pow(2, this.reconnectAttempt - 1), 6000);
    const jitter = Math.round(Math.random() * 250);
    this.emitStatus('reconnecting');

    this.reconnectTimer = setTimeout(() => {
      this.connect();
    }, delay + jitter);
  }

  private startStream(): void {
    if (this.tickTimer) {
      clearInterval(this.tickTimer);
    }

    this.tickTimer = setInterval(() => {
      const batch = this.generateBatch();
      if (batch.length === 0) {
        return;
      }
      for (const listener of this.tickListeners) {
        listener(batch);
      }
    }, this.tickIntervalMs);
  }

  private generateBatch(): PriceTick[] {
    const activeSymbols = Array.from(this.subscribed);
    if (activeSymbols.length === 0) {
      return [];
    }

    const batchSize = Math.min(
      activeSymbols.length,
      Math.max(1, Math.floor(Math.random() * this.maxBatchSize) + 1),
    );
    const picked = new Set<string>();
    while (picked.size < batchSize) {
      const idx = Math.floor(Math.random() * activeSymbols.length);
      picked.add(activeSymbols[idx]);
    }

    const now = Date.now();
    const ticks: PriceTick[] = [];

    for (const symbol of picked) {
      const profile = this.profiles.get(symbol);
      const current = this.prices.get(symbol);
      if (!profile || current === undefined) {
        continue;
      }

      const driftToBase = (profile.basePrice - current) * 0.006;
      const shock = (Math.random() - 0.5) * 2 * profile.volatility;
      const nextPrice = Math.max(
        Number((current * (1 + shock) + driftToBase).toFixed(2)),
        0.5,
      );
      const volumeDelta = Math.round(
        (profile.avgVolume / 3800) * (0.4 + Math.random() * 1.4),
      );

      this.prices.set(symbol, nextPrice);
      ticks.push({
        symbol,
        price: nextPrice,
        volumeDelta,
        timestamp: now,
      });
    }

    return ticks;
  }

  private emitStatus(next: ConnectionStatus): void {
    if (this.status === next) {
      return;
    }
    this.status = next;
    for (const listener of this.statusListeners) {
      listener(next);
    }
  }

  private clearTimers(): void {
    if (this.connectTimer) {
      clearTimeout(this.connectTimer);
      this.connectTimer = null;
    }
    if (this.tickTimer) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }
}

export const marketSocket = new MockMarketSocket();
