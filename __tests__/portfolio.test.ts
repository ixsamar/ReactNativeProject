import {
  STARTING_CASH_BALANCE,
  useMarketStore,
} from '../src/store/marketStore';
import {
  calculatePortfolioTotals,
  evaluateTriggeredAlerts,
} from '../src/utils/alerts';

describe('alerts and paper trading', () => {
  beforeEach(() => {
    useMarketStore.getState().resetMarket();
  });

  test('evaluates above and below alert thresholds', () => {
    const { nextAlerts, triggered } = evaluateTriggeredAlerts(
      [
        {
          id: 'a1',
          symbol: 'RELIANCE',
          direction: 'above',
          targetPrice: 1290,
          createdAt: 1,
          triggeredAt: null,
        },
        {
          id: 'a2',
          symbol: 'INFY',
          direction: 'below',
          targetPrice: 1850,
          createdAt: 1,
          triggeredAt: null,
        },
      ],
      { RELIANCE: 1295.5, INFY: 1875 },
      999,
    );

    expect(triggered).toHaveLength(1);
    expect(triggered[0].id).toBe('a1');
    expect(nextAlerts[0].triggeredAt).toBe(999);
    expect(nextAlerts[1].triggeredAt).toBeNull();
  });

  test('triggers active alert and sets toast on matching socket tick', () => {
    const result = useMarketStore.getState().createAlert('INFY', 'above', 1900);
    expect(result.ok).toBe(true);

    useMarketStore.getState().applyTicks([
      {
        symbol: 'INFY',
        price: 1905.2,
        volumeDelta: 500,
        timestamp: 5000,
      },
    ]);

    const state = useMarketStore.getState();
    const infyAlert = state.alerts.find(a => a.symbol === 'INFY');
    expect(infyAlert?.triggeredAt).toBe(5000);
    expect(state.toast?.symbol).toBe('INFY');
    expect(state.toast?.tone).toBe('alert');
  });

  test('executes buy and sell orders with validation and avg cost math', () => {
    const price = useMarketStore.getState().stocks.INFY.price;

    const badBuy = useMarketStore.getState().placeOrder('INFY', 'buy', 10000);
    expect(badBuy.ok).toBe(false);

    const buy = useMarketStore.getState().placeOrder('INFY', 'buy', 10);
    expect(buy.ok).toBe(true);

    let state = useMarketStore.getState();
    expect(state.positions.INFY.shares).toBe(10);
    expect(state.positions.INFY.avgCost).toBeCloseTo(price, 2);
    expect(state.cashBalance).toBeCloseTo(
      STARTING_CASH_BALANCE - price * 10,
      2,
    );
    expect(state.orders).toHaveLength(1);

    const badSell = useMarketStore.getState().placeOrder('INFY', 'sell', 25);
    expect(badSell.ok).toBe(false);

    const sell = useMarketStore.getState().placeOrder('INFY', 'sell', 10);
    expect(sell.ok).toBe(true);

    state = useMarketStore.getState();
    expect(state.positions.INFY).toBeUndefined();
    expect(state.cashBalance).toBeCloseTo(STARTING_CASH_BALANCE, 2);
    expect(state.orders).toHaveLength(2);
  });

  test('computes portfolio totals accurately', () => {
    const state = useMarketStore.getState();
    const totals = calculatePortfolioTotals(
      state.cashBalance,
      state.positions,
      state.stocks,
    );

    expect(totals.totalEquity).toBeGreaterThan(state.cashBalance);
    expect(totals.investedValue).toBeGreaterThan(0);
    expect(totals.unrealizedPnl).toBeCloseTo(
      totals.investedValue - totals.costBasis,
      2,
    );
  });
});
