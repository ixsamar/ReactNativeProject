import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  ListRenderItemInfo,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ConnectionPill } from '../components/ConnectionPill';
import { EmptyWatchlist } from '../components/EmptyWatchlist';
import { STOCK_ROW_HEIGHT, StockRow } from '../components/StockRow';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { marketSocket } from '../services/marketSocket';
import { useMarketStore } from '../store/marketStore';
import { colors, radius, spacing, typography } from '../theme/tokens';
import { formatPercent } from '../utils/formatters';

type WatchlistNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Watchlist'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export const WatchlistScreen = () => {
  const navigation = useNavigation<WatchlistNavProp>();
  const [refreshing, setRefreshing] = useState(false);

  const stocks = useMarketStore(state => state.stocks);
  const stockOrder = useMarketStore(state => state.stockOrder);
  const watchlist = useMarketStore(state => state.watchlist);
  const connectionStatus = useMarketStore(state => state.connectionStatus);
  const feedPaused = useMarketStore(state => state.feedPaused);
  const setFeedPaused = useMarketStore(state => state.setFeedPaused);

  const starredSymbols = useMemo(
    () => stockOrder.filter(symbol => Boolean(watchlist[symbol])),
    [stockOrder, watchlist],
  );

  const summary = useMemo(() => {
    if (starredSymbols.length === 0) {
      return { avgChange: 0, gainers: 0, losers: 0 };
    }
    let totalPct = 0;
    let gainers = 0;
    let losers = 0;
    for (const symbol of starredSymbols) {
      const stock = stocks[symbol];
      if (!stock) {
        continue;
      }
      totalPct += stock.changePct;
      if (stock.change >= 0) {
        gainers += 1;
      } else {
        losers += 1;
      }
    }
    return {
      avgChange: totalPct / starredSymbols.length,
      gainers,
      losers,
    };
  }, [starredSymbols, stocks]);

  const handleSelectStock = useCallback(
    (symbol: string) => {
      navigation.navigate('StockDetail', { symbol });
    },
    [navigation],
  );

  const handleBrowseMarkets = useCallback(() => {
    navigation.navigate('Markets');
  }, [navigation]);

  const handleToggleFeed = useCallback(() => {
    setFeedPaused(!feedPaused);
  }, [feedPaused, setFeedPaused]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setFeedPaused(false);
    marketSocket.disconnect();
    marketSocket.connect();
    setTimeout(() => {
      setRefreshing(false);
    }, 550);
  }, [setFeedPaused]);

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<string>) => (
      <StockRow symbol={item} onSelect={handleSelectStock} />
    ),
    [handleSelectStock],
  );

  const keyExtractor = useCallback((symbol: string) => symbol, []);

  const getItemLayout = useCallback(
    (_data: ArrayLike<string> | null | undefined, index: number) => ({
      length: STOCK_ROW_HEIGHT,
      offset: STOCK_ROW_HEIGHT * index,
      index,
    }),
    [],
  );

  const avgPositive = summary.avgChange >= 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Watchlist</Text>
          <Text style={styles.subtitle}>
            {starredSymbols.length}{' '}
            {starredSymbols.length === 1 ? 'symbol' : 'symbols'} tracked live
          </Text>
        </View>
        <ConnectionPill
          status={connectionStatus}
          paused={feedPaused}
          onPress={handleToggleFeed}
        />
      </View>

      {starredSymbols.length === 0 ? (
        <EmptyWatchlist onBrowseMarkets={handleBrowseMarkets} />
      ) : (
        <>
          <View style={styles.summaryCard}>
            <View style={styles.summaryBlock}>
              <Text style={styles.summaryLabel}>Avg Daily Move</Text>
              <Text
                style={[
                  styles.summaryValue,
                  { color: avgPositive ? colors.gain : colors.loss },
                ]}
              >
                {formatPercent(summary.avgChange)}
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.summaryBlock}>
              <Text style={styles.summaryLabel}>Gainers</Text>
              <Text style={[styles.summaryValue, { color: colors.gain }]}>
                {summary.gainers}
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.summaryBlock}>
              <Text style={styles.summaryLabel}>Decliners</Text>
              <Text style={[styles.summaryValue, { color: colors.loss }]}>
                {summary.losers}
              </Text>
            </View>
          </View>

          <View style={styles.columnHeader}>
            <Text style={styles.colLabel}>Starred Symbols</Text>
            <Text style={styles.colLabel}>Price / 24h</Text>
          </View>

          <FlatList
            data={starredSymbols}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            getItemLayout={getItemLayout}
            initialNumToRender={10}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor={colors.accent}
                colors={[colors.accent]}
              />
            }
            contentContainerStyle={styles.listContent}
          />
        </>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  title: {
    color: colors.textPrimary,
    fontSize: typography.title,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: typography.caption,
    marginTop: 2,
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    marginTop: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingVertical: spacing.lg,
  },
  summaryBlock: {
    flex: 1,
    alignItems: 'center',
  },
  summaryLabel: {
    color: colors.textMuted,
    fontSize: typography.caption,
    fontWeight: '500',
  },
  summaryValue: {
    color: colors.textPrimary,
    fontSize: typography.heading,
    fontWeight: '800',
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  divider: {
    width: StyleSheet.hairlineWidth,
    height: 32,
    backgroundColor: colors.border,
  },
  columnHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  colLabel: {
    color: colors.textMuted,
    fontSize: typography.micro,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  listContent: {
    paddingBottom: spacing.xl,
  },
});
