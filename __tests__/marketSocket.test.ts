import { SEED_STOCKS } from '../src/data/stocks';
import { MockMarketSocket } from '../src/services/marketSocket';
import { ConnectionStatus } from '../src/types/market';

describe('MockMarketSocket', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('transitions through connecting to connected and emits ticks', () => {
    const socket = new MockMarketSocket({
      profiles: SEED_STOCKS.slice(0, 3),
      connectDelayMs: 200,
      tickIntervalMs: 500,
      maxBatchSize: 2,
    });

    const statuses: ConnectionStatus[] = [];
    const received: string[] = [];

    socket.onStatus(status => statuses.push(status));
    socket.onTick(ticks => {
      for (const tick of ticks) {
        received.push(tick.symbol);
      }
    });

    socket.subscribe(['RELIANCE', 'TCS']);
    socket.connect();

    expect(statuses).toEqual(['disconnected', 'connecting']);

    jest.advanceTimersByTime(250);
    expect(statuses).toEqual(['disconnected', 'connecting', 'connected']);

    jest.advanceTimersByTime(600);
    expect(received.length).toBeGreaterThan(0);

    socket.disconnect();
    expect(statuses[statuses.length - 1]).toBe('disconnected');
  });
});
