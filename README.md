# Mini Trading App

A React Native take-home trading app featuring live socket price updates, an interactive multi-timeframe historical chart, and a synced watchlist across screens.

## Features

- **Live Markets List (NSE · INR `₹`)**
  - Displays 14 flagship Indian equities (`RELIANCE`, `TCS`, `HDFCBANK`, `INFY`, `ICICIBANK`, `BHARTIARTL`, `SBIN`, `ITC`, `LT`, `MARUTI`, `WIPRO`, `TATAMOTORS`, `ADANIENT`, `ZOMATO`) formatted in `en-IN` rupees (`₹`) with Crores / Lakh Crores market caps and volumes.
  - Real-time updates stream through a swappable socket transport (`MarketTransport`) with batched ticks, per-symbol volatility, and subtle green/red flash feedback on price movement.
  - Live connection status pill (`Live`, `Connecting`, `Reconnecting`, `Offline`, `Paused`) — tap it to pause or resume the stream and verify lifecycle transitions.
  - Search by ticker, company name, or sector; filter by `All`, `Gainers`, `Losers`, or `Starred`; cycle sort by `A-Z`, `Price`, `Change %`, or `Volume`.
- **Stock Detail & Interactive Chart**
  - Hero live price with period-aware dollar and percentage delta.
  - Scrubbable `react-native-svg` line/area chart (`PanResponder`) with crosshair dot, gradient fill, previous-close reference line on `1D`, and live right-edge updates as new ticks arrive.
  - Timeframe selector: `1D`, `1W`, `1M`, `3M`, `1Y`, `ALL`.
  - Key statistics grid (`Open`, `Previous Close`, `Day High`, `Day Low`, `Volume`, `Market Cap`, `P/E Ratio`, `52W Range`) and company overview.
- **Synced Watchlist**
  - Star/unstar from any row or the detail screen — reflected immediately on the `Markets` filter, `Watchlist` tab, tab badge count, and detail header.
  - Watchlist summary strip showing average daily move, gainers, and decliners, pull-to-refresh reconnect, and an empty state with a shortcut back to `Markets`.
- **Paper Trading & Portfolio**
  - `Buy` / `Sell` order sheet on `StockDetail` with quick share presets, buying-power and share-count validation, live order total, and confirmation toasts.
  - Dedicated `Portfolio` tab displaying total equity, invested vs. buying-power allocation bar, live unrealized P&L across open positions, and recent order activity.
- **Live Price Alerts**
  - Arm `Above` / `Below` target alerts from `StockDetail` with `-5%`, `-2%`, `+2%`, `+5%` presets or custom target prices.
  - Alerts evaluate automatically inside `applyTicks` when live socket updates arrive, triggering an animated in-app toast banner that jumps directly to that stock.
  - Active alert indicator bell appears on matching rows in `Markets` and `Watchlist`, and alerts can be managed or cleared from `Portfolio`.
- **52-Week Range & Feed Diagnostics**
  - Visual 52-week range indicator bar on `StockDetail` showing current price percentile.
  - Pull-to-refresh reconnect on `Markets` / `Watchlist`, plus a **Drop Feed** diagnostic button in `Portfolio` to verify exponential-backoff socket recovery live.

## Project Structure

```text
.
├── .agent/                      # Committed AI rules, skill checklist, and prompt log
├── __tests__/                   # Jest tests for utils, store, and socket lifecycle
├── src/
│   ├── components/              # Reusable UI (StockRow, PriceChart, Sparkline, etc.)
│   ├── data/                    # Stock profiles & deterministic historical generator
│   ├── hooks/                   # AppState-aware feed hook & historical series memo
│   ├── navigation/              # Native stack + bottom tabs
│   ├── screens/                 # Markets, Watchlist, StockDetail
│   ├── services/                # MarketTransport mock socket & watchlist storage adapter
│   ├── store/                   # Normalized Zustand store & filter/sort helpers
│   ├── theme/                   # Design tokens (colors, spacing, radius, typography)
│   ├── types/                   # Shared domain & transport types
│   └── utils/                   # Pure price formatters & SVG chart geometry
└── App.tsx
```

## How to Run

### Prerequisites
- Node.js `>= 22.11.0`
- Xcode (for iOS Simulator) or Android Studio (for Android Emulator)
- CocoaPods (for iOS)

### Install & Start

```bash
npm install

# iOS (pods are already installed if unchanged)
cd ios && bundle exec pod install && cd ..

# Start Metro
npm start

# In a separate terminal, run on iOS or Android
npm run ios
# or
npm run android
```

### Checks & Tests

```bash
npx tsc --noEmit
npm run lint
npm test
```

## Key Decisions & Trade-offs

1. **Swappable socket transport (`MarketTransport`)**
   - `MockMarketSocket` behaves like a real streaming socket: async connect, subscribe/unsubscribe, batched ticks, mean-reverting random walk scaled by each stock's volatility, and exponential-backoff reconnection.
   - Keeping screens and store coupled only to `MarketTransport` means replacing the mock with a real `WebSocket` adapter requires zero UI changes, and reviewers can run the app immediately without starting a separate backend server.

2. **Normalized Zustand store + granular selectors**
   - Quotes are stored as `Record<string, StockQuote>`. When a batch updates `RELIANCE` and `TCS`, untouched stock objects keep their exact reference.
   - Each `StockRow` is wrapped in `React.memo` and subscribes strictly to its own symbol (`stocks[symbol]`, `watchlist[symbol]`, `tickDirections[symbol]`), preventing whole-list re-renders on every tick.

3. **Pure SVG charts & icons (`react-native-svg`)**
   - Using `react-native-svg` (already installed in the project) avoids extra native linking, keeps icons crisp across densities, and gives full control over touch scrubbing and reference lines.
   - `PanResponder` handles horizontal scrubbing cleanly without extra gesture-handler conflicts inside `ScrollView`.

4. **Tabular numerals (`tabular-nums`)**
   - All live prices, percentages, and stats use `fontVariant: ['tabular-nums']` so numbers stay aligned and never jitter horizontally as ticks stream in.

5. **`AppState`-aware lifecycle**
   - `useMarketFeed` disconnects the socket when the app enters the background and reconnects on return (unless manually paused), conserving battery and network resources like a production trading client.

6. **Watchlist persistence boundary**
   - Adding `AsyncStorage` or `MMKV` would introduce a new native dependency requiring a native rebuild. Instead, `src/services/watchlistStorage.ts` provides a clean storage adapter interface backed by memory today — swapping in `AsyncStorage` or `MMKV` is a one-file change.

## AI Workflow

This repository commits its AI setup under `.agent/`:
- **`.agent/rules/project-rules.md`** — Guardrails for architecture boundaries, performance, TypeScript discipline, and accessibility.
- **`.agent/skills/trading-feature/SKILL.md`** — Repeatable checklist for extending the app.
- **`.agent/prompts/build-prompts.md`** — Key prompts used across planning, implementation, and verification.

I used Antigravity (Gemini) to accelerate scaffolding, verify SVG geometry calculations, and generate unit test coverage, while guiding architecture choices, reviewing every component for performance and UX polish, and verifying TypeScript, linting, and tests end to end.
