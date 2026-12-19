import { useEffect } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { marketSocket } from '../services/marketSocket';
import { useMarketStore } from '../store/marketStore';

export const useMarketFeed = (): void => {
  const stockOrder = useMarketStore(state => state.stockOrder);
  const feedPaused = useMarketStore(state => state.feedPaused);
  const applyTicks = useMarketStore(state => state.applyTicks);
  const setConnectionStatus = useMarketStore(
    state => state.setConnectionStatus,
  );

  useEffect(() => {
    const unsubscribeTicks = marketSocket.onTick(applyTicks);
    const unsubscribeStatus = marketSocket.onStatus(setConnectionStatus);
    marketSocket.subscribe(stockOrder);

    return () => {
      unsubscribeTicks();
      unsubscribeStatus();
      marketSocket.unsubscribe(stockOrder);
      marketSocket.disconnect();
    };
  }, [applyTicks, setConnectionStatus, stockOrder]);

  useEffect(() => {
    if (feedPaused) {
      marketSocket.disconnect();
      return;
    }

    if (AppState.currentState === 'active') {
      marketSocket.connect();
    }

    const subscription = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        if (nextState === 'active' && !useMarketStore.getState().feedPaused) {
          marketSocket.connect();
        } else if (nextState === 'background' || nextState === 'inactive') {
          marketSocket.disconnect();
        }
      },
    );

    return () => {
      subscription.remove();
    };
  }, [feedPaused]);
};
