---
name: trading-feature
description: End-to-end checklist for adding a new screen, metric, chart period, or real-time market event to the Mini Trading App.
---

# Adding a Trading Feature

1. **Model the contract first**
   - Update `src/types/market.ts` with any new fields, enums, or transport events.
   - Do not leak mock-only shapes into screen props.

2. **Keep pure logic testable**
   - Put formatting, delta calculations, or geometry transformations in `src/utils/`.
   - Add unit tests in `__tests__/` before wiring into UI.

3. **Update normalized state cleanly**
   - In `src/store/marketStore.ts`, preserve object references for untouched symbols so unrelated `StockRow` items never re-render.
   - Export narrow selector helpers where multiple screens need derived data.

4. **Wire transport lifecycle safely**
   - Subscribe on mount, unsubscribe on unmount, and respect `AppState` and `feedPaused`.
   - Never call timers directly inside components.

5. **Build polished, accessible UI**
   - Use design tokens from `src/theme/tokens.ts`.
   - Use `tabular-nums` for live numbers.
   - Add `accessibilityLabel` and `hitSlop` on interactive icons.
   - Keep component files free of inline comments.

6. **Verify before finishing**
   - Run `npx tsc --noEmit`
   - Run `npm test`
   - Run `npm run lint`
