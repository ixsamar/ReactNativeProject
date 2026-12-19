# Build Prompts Log

Selected prompts used during the take-home build:

## 1. Architecture & Cleanup
> Clean out unused template/demo files from `main`. Design a scalable React Native mini trading app structure with a normalized Zustand store, a swappable `MarketTransport` socket interface, an in-memory watchlist storage adapter, and pure utilities for chart geometry and price formatting.

## 2. Real-Time Feed Design
> Implement `MockMarketSocket` behind `MarketTransport` with batched ticks, realistic mean-reverting random walk volatility per ticker, exponential backoff reconnect handling, and `AppState` background pause/resume via `useMarketFeed`.

## 3. High-Craft UI & Interactive Chart
> Build a dark fintech UI with `Markets`, `Watchlist`, and `StockDetail` screens. Include memoized `StockRow` items with tabular numerals, subtle tick flash feedback, inline SVG sparklines, search/filter/sort controls, and a scrubbable SVG historical chart supporting `1D`, `1W`, `1M`, `3M`, `1Y`, and `ALL` timeframes.

## 4. Verification & Documentation
> Add focused Jest tests for formatters, chart geometry, normalized store updates, and socket lifecycle. Verify TypeScript types, ESLint, and tests, then write a clear README explaining architecture decisions, trade-offs, and AI workflow.
