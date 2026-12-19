import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  ListRenderItemInfo,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ConnectionPill } from '../components/ConnectionPill';
import { CloseIcon, SearchIcon } from '../components/Icons';
import { STOCK_ROW_HEIGHT, StockRow } from '../components/StockRow';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { marketSocket } from '../services/marketSocket';
import { filterAndSortSymbols, useMarketStore } from '../store/marketStore';
import { colors, radius, spacing, typography } from '../theme/tokens';
import { MarketFilter, SortOption } from '../types/market';
import { formatRelativeClock } from '../utils/formatters';

type MarketsNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Markets'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const FILTERS: { key: MarketFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'gainers', label: 'Gainers' },
  { key: 'losers', label: 'Losers' },
  { key: 'watchlist', label: 'Starred' },
];

const SORT_OPTIONS: { key: SortOption; label: string }[] = [
  { key: 'symbol', label: 'A-Z' },
  { key: 'price', label: 'Price' },
  { key: 'changePct', label: 'Change %' },
  { key: 'volume', label: 'Volume' },
];

export const MarketsScreen = () => {
  const navigation = useNavigation<MarketsNavProp>();
  const [refreshing, setRefreshing] = useState(false);

  const stocks = useMarketStore(state => state.stocks);
  const stockOrder = useMarketStore(state => state.stockOrder);
  const watchlist = useMarketStore(state => state.watchlist);
  const connectionStatus = useMarketStore(state => state.connectionStatus);
  const feedPaused = useMarketStore(state => state.feedPaused);
  const lastUpdatedAt = useMarketStore(state => state.lastUpdatedAt);
  const searchQuery = useMarketStore(state => state.searchQuery);
  const activeFilter = useMarketStore(state => state.activeFilter);
  const sortBy = useMarketStore(state => state.sortBy);

  const setFeedPaused = useMarketStore(state => state.setFeedPaused);
  const setSearchQuery = useMarketStore(state => state.setSearchQuery);
  const setActiveFilter = useMarketStore(state => state.setActiveFilter);
  const setSortBy = useMarketStore(state => state.setSortBy);

  const visibleSymbols = useMemo(
    () =>
      filterAndSortSymbols(
        stockOrder,
        stocks,
        watchlist,
        searchQuery,
        activeFilter,
        sortBy,
      ),
    [stockOrder, stocks, watchlist, searchQuery, activeFilter, sortBy],
  );

  const breadth = useMemo(() => {
    let gainers = 0;
    let losers = 0;
    for (const symbol of stockOrder) {
      const quote = stocks[symbol];
      if (!quote) {
        continue;
      }
      if (quote.change >= 0) {
        gainers += 1;
      } else {
        losers += 1;
      }
    }
    return { gainers, losers };
  }, [stockOrder, stocks]);

  const handleSelectStock = useCallback(
    (symbol: string) => {
      navigation.navigate('StockDetail', { symbol });
    },
    [navigation],
  );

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

  const handleCycleSort = useCallback(() => {
    const idx = SORT_OPTIONS.findIndex(option => option.key === sortBy);
    const next = SORT_OPTIONS[(idx + 1) % SORT_OPTIONS.length];
    setSortBy(next.key);
  }, [setSortBy, sortBy]);

  const currentSortLabel =
    SORT_OPTIONS.find(option => option.key === sortBy)?.label ?? 'A-Z';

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

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Markets</Text>
          <Text style={styles.subtitle}>
            {breadth.gainers} up · {breadth.losers} down ·{' '}
            {formatRelativeClock(lastUpdatedAt)}
          </Text>
        </View>
        <ConnectionPill
          status={connectionStatus}
          paused={feedPaused}
          onPress={handleToggleFeed}
        />
      </View>

      <View style={styles.searchWrap}>
        <SearchIcon size={17} color={colors.textMuted} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search ticker, company, or sector"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="search"
          style={styles.searchInput}
        />
        {searchQuery.length > 0 ? (
          <Pressable
            onPress={() => setSearchQuery('')}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
          >
            <CloseIcon size={16} color={colors.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.controlsRow}>
        <View style={styles.filterGroup}>
          {FILTERS.map(filter => {
            const isActive = filter.key === activeFilter;
            return (
              <Pressable
                key={filter.key}
                onPress={() => setActiveFilter(filter.key)}
                style={[styles.filterChip, isActive && styles.filterChipActive]}
              >
                <Text
                  style={[
                    styles.filterText,
                    isActive && styles.filterTextActive,
                  ]}
                >
                  {filter.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={handleCycleSort}
          style={({ pressed }) => [
            styles.sortPill,
            pressed && styles.sortPillPressed,
          ]}
        >
          <Text style={styles.sortText}>Sort: {currentSortLabel}</Text>
        </Pressable>
      </View>

      <View style={styles.columnHeader}>
        <Text style={styles.colLabel}>Symbol</Text>
        <Text style={styles.colLabel}>Price / 24h</Text>
      </View>

      <FlatList
        data={visibleSymbols}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        getItemLayout={getItemLayout}
        initialNumToRender={10}
        maxToRenderPerBatch={8}
        windowSize={7}
        removeClippedSubviews
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
        contentContainerStyle={
          visibleSymbols.length === 0 ? styles.emptyContainer : styles.listContent
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No matching stocks</Text>
            <Text style={styles.emptySubtitle}>
              Try clearing your search or switching the active filter.
            </Text>
          </View>
        }
      />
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
    fontVariant: ['tabular-nums'],
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    marginHorizontal: spacing.lg,
    paddingHorizontal: spacing.md,
    height: 44,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: typography.body,
    paddingVertical: 0,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  filterGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderSubtle,
  },
  filterChipActive: {
    backgroundColor: colors.accentBg,
    borderColor: colors.accent,
  },
  filterText: {
    color: colors.textSecondary,
    fontSize: typography.caption,
    fontWeight: '600',
  },
  filterTextActive: {
    color: colors.textPrimary,
  },
  sortPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceElevated,
  },
  sortPillPressed: {
    opacity: 0.75,
  },
  sortText: {
    color: colors.textSecondary,
    fontSize: typography.caption,
    fontWeight: '600',
  },
  columnHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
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
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: spacing.xxxl,
  },
  emptyTitle: {
    color: colors.textPrimary,
    fontSize: typography.subheading,
    fontWeight: '700',
  },
  emptySubtitle: {
    color: colors.textSecondary,
    fontSize: typography.label,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
});
