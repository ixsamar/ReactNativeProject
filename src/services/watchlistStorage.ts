import { DEFAULT_WATCHLIST_SYMBOLS } from '../data/stocks';

export interface WatchlistStorageAdapter {
  load(): string[];
  save(symbols: string[]): void;
}

class MemoryWatchlistStorage implements WatchlistStorageAdapter {
  private symbols: string[];

  constructor(initialSymbols: string[]) {
    this.symbols = [...initialSymbols];
  }

  load(): string[] {
    return [...this.symbols];
  }

  save(symbols: string[]): void {
    this.symbols = [...symbols];
  }
}

export const watchlistStorage: WatchlistStorageAdapter =
  new MemoryWatchlistStorage(DEFAULT_WATCHLIST_SYMBOLS);
