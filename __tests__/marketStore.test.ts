import {
  filterAndSortSymbols,
  useMarketStore,
} from '../src/store/marketStore';

describe('marketStore', () => {
  beforeEach(() => {
    useMarketStore.getState().resetMarket();
  });

  test('applies live ticks only to targeted symbols and preserves others', () => {
    const before = useMarketStore.getState().stocks;
    const prevReliance = before.RELIANCE;
    const prevTcs = before.TCS;

    useMarketStore.getState().applyTicks([
      {
        symbol: 'RELIANCE',
        price: prevReliance.price + 12.5,
        volumeDelta: 1200,
        timestamp: 1234567890,
      },
    ]);

    const after = useMarketStore.getState();
    expect(after.stocks.RELIANCE.price).toBeCloseTo(
      prevReliance.price + 12.5,
      2,
    );
    expect(after.stocks.RELIANCE.volume).toBe(prevReliance.volume + 1200);
    expect(after.tickDirections.RELIANCE).toBe('up');
    expect(after.lastUpdatedAt).toBe(1234567890);
    expect(after.stocks.TCS).toBe(prevTcs);
  });

  test('toggles watchlist symbols on and off', () => {
    const store = useMarketStore.getState();
    const initial = Boolean(store.watchlist.SBIN);

    store.toggleWatchlist('SBIN');
    expect(Boolean(useMarketStore.getState().watchlist.SBIN)).toBe(!initial);

    store.toggleWatchlist('SBIN');
    expect(Boolean(useMarketStore.getState().watchlist.SBIN)).toBe(initial);
  });

  test('filters and sorts symbols by query, filter, and sort option', () => {
    const state = useMarketStore.getState();

    const bySearch = filterAndSortSymbols(
      state.stockOrder,
      state.stocks,
      state.watchlist,
      'infosys',
      'all',
      'symbol',
    );
    expect(bySearch).toEqual(['INFY']);

    const byWatchlist = filterAndSortSymbols(
      state.stockOrder,
      state.stocks,
      { RELIANCE: true, TCS: true },
      '',
      'watchlist',
      'symbol',
    );
    expect(byWatchlist).toEqual(['RELIANCE', 'TCS']);

    const byPrice = filterAndSortSymbols(
      ['ZOMATO', 'MARUTI', 'ITC'],
      state.stocks,
      state.watchlist,
      '',
      'all',
      'price',
    );
    expect(byPrice[0]).toBe('MARUTI');
    expect(byPrice[2]).toBe('ZOMATO');
  });
});
