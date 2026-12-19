# Project Engineering Rules

## Architecture & Boundaries
- Keep domain types in `src/types/market.ts`.
- Keep transport logic isolated behind the `MarketTransport` interface in `src/services/marketSocket.ts` so the mock stream can be swapped for a real `WebSocket` without touching UI or store code.
- Keep persistence behind `src/services/watchlistStorage.ts` so `AsyncStorage` or `MMKV` can replace the in-memory adapter in one file.
- Store quotes normalized by symbol (`Record<string, StockQuote>`) in Zustand so every tick updates only the affected symbol reference.

## Performance Standards
- Every `FlatList` row subscribes via granular selectors (`state.stocks[symbol]`, `state.watchlist[symbol]`, `state.tickDirections[symbol]`).
- Wrap list rows and sparklines in `React.memo`.
- Provide fixed `getItemLayout` for `FlatList` rows to keep scrolling smooth on low-end devices.
- Always format live prices and percentages with `fontVariant: ['tabular-nums']` to eliminate horizontal jitter during ticks.

## Code Style & Cleanliness
- TypeScript strict typing with no `any`.
- Keep UI components and screens concise and self-documenting (no noisy inline comments inside components or screens).
- Pure calculation helpers (formatting, chart bounds, SVG paths, delta math) belong in `src/utils/` and must have unit tests in `__tests__/`.
- Follow `.prettierrc.js` (`singleQuote: true`, `trailingComma: 'all'`, `arrowParens: 'avoid'`).
- Avoid adding native dependencies unless strictly required; prefer `react-native-svg` for icons, sparklines, and charts.

## UX & Accessibility
- Support empty, paused, connecting, reconnecting, and offline states explicitly.
- Give icon-only pressables clear `accessibilityRole`, `accessibilityLabel`, and comfortable `hitSlop`.
- Respect safe areas across notched iOS and Android devices.
- Pause socket streaming when the app moves to background (`AppState`) and resume automatically on return.
