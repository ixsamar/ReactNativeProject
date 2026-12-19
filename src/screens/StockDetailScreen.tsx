import React, { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AlertModal } from '../components/AlertModal';
import {
  BellIcon,
  ChevronLeftIcon,
  StarIcon,
  TrendArrowIcon,
} from '../components/Icons';
import { PriceChart } from '../components/PriceChart';
import { RangeBar } from '../components/RangeBar';
import { StatGrid, StatItem } from '../components/StatGrid';
import { TimeframeSelector } from '../components/TimeframeSelector';
import { TradeModal } from '../components/TradeModal';
import { useHistoricalSeries } from '../hooks/useHistoricalSeries';
import { RootStackParamList } from '../navigation/types';
import { useMarketStore } from '../store/marketStore';
import { colors, radius, spacing, typography } from '../theme/tokens';
import { OrderSide, PricePoint, Timeframe } from '../types/market';
import { calculatePositionMetrics } from '../utils/alerts';
import { computeSeriesDelta } from '../utils/chart';
import {
  formatCompactNumber,
  formatMarketCap,
  formatPercent,
  formatPrice,
  formatSignedPrice,
  formatTimestamp,
  getTimeframeLabel,
} from '../utils/formatters';

type DetailRouteProp = RouteProp<RootStackParamList, 'StockDetail'>;
type DetailNavProp = NativeStackNavigationProp<
  RootStackParamList,
  'StockDetail'
>;

export const StockDetailScreen = () => {
  const navigation = useNavigation<DetailNavProp>();
  const route = useRoute<DetailRouteProp>();
  const { symbol } = route.params;

  const [timeframe, setTimeframe] = useState<Timeframe>('1D');
  const [scrubPoint, setScrubPoint] = useState<PricePoint | null>(null);
  const [tradeSide, setTradeSide] = useState<OrderSide | null>(null);
  const [alertModalVisible, setAlertModalVisible] = useState(false);

  const stock = useMarketStore(state => state.stocks[symbol]);
  const isStarred = useMarketStore(state => Boolean(state.watchlist[symbol]));
  const position = useMarketStore(state => state.positions[symbol]);
  const hasActiveAlert = useMarketStore(state =>
    state.alerts.some(
      alert => alert.symbol === symbol && alert.triggeredAt === null,
    ),
  );
  const toggleWatchlist = useMarketStore(state => state.toggleWatchlist);

  const series = useHistoricalSeries(
    symbol,
    timeframe,
    stock?.price,
    stock?.updatedAt,
  );

  const positionMetrics = useMemo(
    () => (position ? calculatePositionMetrics(position, stock) : null),
    [position, stock],
  );

  const referencePrice =
    timeframe === '1D' && stock ? stock.previousClose : series[0]?.value;

  const displayDelta = useMemo(() => {
    if (scrubPoint && referencePrice !== undefined) {
      const change = scrubPoint.value - referencePrice;
      const changePct =
        referencePrice > 0 ? (change / referencePrice) * 100 : 0;
      return { change, changePct, isPositive: change >= 0 };
    }
    return computeSeriesDelta(series, referencePrice);
  }, [scrubPoint, referencePrice, series]);

  const handleToggleStar = useCallback(() => {
    toggleWatchlist(symbol);
  }, [symbol, toggleWatchlist]);

  const handleTimeframeSelect = useCallback((next: Timeframe) => {
    setScrubPoint(null);
    setTimeframe(next);
  }, []);

  const stats: StatItem[] = useMemo(() => {
    if (!stock) {
      return [];
    }
    return [
      { label: 'Open', value: formatPrice(stock.open) },
      { label: 'Previous Close', value: formatPrice(stock.previousClose) },
      { label: 'Day High', value: formatPrice(stock.dayHigh) },
      { label: 'Day Low', value: formatPrice(stock.dayLow) },
      { label: 'Volume', value: formatCompactNumber(stock.volume) },
      { label: 'Market Cap', value: formatMarketCap(stock.marketCap) },
      {
        label: 'P/E Ratio',
        value: stock.peRatio !== null ? stock.peRatio.toFixed(1) : '—',
      },
      {
        label: 'Avg Volume',
        value: formatCompactNumber(stock.avgVolume),
      },
    ];
  }, [stock]);

  if (!stock) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.notFound}>
          <Text style={styles.notFoundTitle}>Stock not found</Text>
          <Pressable
            onPress={() => navigation.goBack()}
            style={styles.backFallback}
          >
            <Text style={styles.backFallbackText}>Go Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const accentColor = displayDelta.isPositive ? colors.gain : colors.loss;
  const displayedPrice = scrubPoint ? scrubPoint.value : stock.price;
  const periodCaption = scrubPoint
    ? formatTimestamp(scrubPoint.timestamp, timeframe)
    : getTimeframeLabel(timeframe);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={({ pressed }) => [
            styles.iconButton,
            pressed && styles.iconButtonPressed,
          ]}
        >
          <ChevronLeftIcon size={22} color={colors.textPrimary} />
        </Pressable>

        <View style={styles.headerCenter}>
          <Text style={styles.headerSymbol}>{stock.symbol}</Text>
          <Text style={styles.headerMeta}>
            {stock.exchange} · {stock.sector}
          </Text>
        </View>

        <View style={styles.headerActions}>
          <Pressable
            onPress={() => setAlertModalVisible(true)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Price alerts for ${stock.symbol}`}
            style={({ pressed }) => [
              styles.iconButton,
              hasActiveAlert && styles.starActiveButton,
              pressed && styles.iconButtonPressed,
            ]}
          >
            <BellIcon
              size={18}
              color={hasActiveAlert ? colors.star : colors.textSecondary}
              filled={hasActiveAlert}
            />
          </Pressable>

          <Pressable
            onPress={handleToggleStar}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={
              isStarred
                ? `Remove ${stock.symbol} from watchlist`
                : `Add ${stock.symbol} to watchlist`
            }
            style={({ pressed }) => [
              styles.iconButton,
              isStarred && styles.starActiveButton,
              pressed && styles.iconButtonPressed,
            ]}
          >
            <StarIcon
              size={19}
              color={isStarred ? colors.star : colors.textSecondary}
              filled={isStarred}
            />
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <Text style={styles.companyName}>{stock.name}</Text>
          <Text style={styles.heroPrice}>{formatPrice(displayedPrice)}</Text>
          <View style={styles.deltaRow}>
            <View
              style={[
                styles.deltaPill,
                {
                  backgroundColor: displayDelta.isPositive
                    ? colors.gainBg
                    : colors.lossBg,
                },
              ]}
            >
              <TrendArrowIcon
                size={12}
                color={accentColor}
                up={displayDelta.isPositive}
              />
              <Text style={[styles.deltaText, { color: accentColor }]}>
                {formatSignedPrice(displayDelta.change)} (
                {formatPercent(displayDelta.changePct)})
              </Text>
            </View>
            <Text style={styles.periodLabel}>{periodCaption}</Text>
          </View>
        </View>

        <View style={styles.chartWrap}>
          <PriceChart
            points={series}
            height={230}
            isPositive={displayDelta.isPositive}
            baseline={timeframe === '1D' ? stock.previousClose : undefined}
            onScrub={setScrubPoint}
          />
        </View>

        <View style={styles.selectorWrap}>
          <TimeframeSelector
            selected={timeframe}
            onSelect={handleTimeframeSelect}
            accentColor={accentColor}
          />
        </View>

        {positionMetrics ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Position</Text>
            <View style={styles.positionCard}>
              <View>
                <Text style={styles.positionPrimary}>
                  {positionMetrics.shares}{' '}
                  {positionMetrics.shares === 1 ? 'share' : 'shares'}
                </Text>
                <Text style={styles.positionMeta}>
                  Avg cost {formatPrice(positionMetrics.avgCost)}
                </Text>
              </View>
              <View style={styles.positionRight}>
                <Text style={styles.positionPrimary}>
                  {formatPrice(positionMetrics.marketValue)}
                </Text>
                <Text
                  style={[
                    styles.positionMeta,
                    {
                      color:
                        positionMetrics.unrealizedPnl >= 0
                          ? colors.gain
                          : colors.loss,
                    },
                  ]}
                >
                  {formatSignedPrice(positionMetrics.unrealizedPnl)} (
                  {formatPercent(positionMetrics.unrealizedPnlPct)})
                </Text>
              </View>
            </View>
          </View>
        ) : null}

        <View style={styles.section}>
          <RangeBar
            low={stock.week52Low}
            high={stock.week52High}
            current={stock.price}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Key Statistics</Text>
          <StatGrid items={stats} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About {stock.name}</Text>
          <View style={styles.aboutCard}>
            <Text style={styles.aboutText}>{stock.description}</Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.tradeBar}>
        <Pressable
          onPress={() => setTradeSide('sell')}
          disabled={!positionMetrics}
          style={({ pressed }) => [
            styles.tradeBtn,
            styles.sellBtn,
            !positionMetrics && styles.tradeBtnDisabled,
            pressed && styles.iconButtonPressed,
          ]}
        >
          <Text
            style={[
              styles.sellBtnText,
              !positionMetrics && styles.disabledText,
            ]}
          >
            Sell
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setTradeSide('buy')}
          style={({ pressed }) => [
            styles.tradeBtn,
            styles.buyBtn,
            pressed && styles.iconButtonPressed,
          ]}
        >
          <Text style={styles.buyBtnText}>Buy {stock.symbol}</Text>
        </Pressable>
      </View>

      <TradeModal
        visible={tradeSide !== null}
        symbol={symbol}
        initialSide={tradeSide ?? 'buy'}
        onClose={() => setTradeSide(null)}
      />

      <AlertModal
        visible={alertModalVisible}
        symbol={symbol}
        onClose={() => setAlertModalVisible(false)}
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
    paddingVertical: spacing.sm,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starActiveButton: {
    backgroundColor: colors.starBg,
    borderColor: colors.star,
  },
  iconButtonPressed: {
    opacity: 0.72,
  },
  headerCenter: {
    alignItems: 'center',
    flex: 1,
    paddingHorizontal: spacing.sm,
  },
  headerSymbol: {
    color: colors.textPrimary,
    fontSize: typography.subheading,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  headerMeta: {
    color: colors.textMuted,
    fontSize: typography.micro,
    fontWeight: '500',
    marginTop: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  hero: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  companyName: {
    color: colors.textSecondary,
    fontSize: typography.body,
    fontWeight: '500',
  },
  heroPrice: {
    color: colors.textPrimary,
    fontSize: typography.hero,
    fontWeight: '800',
    letterSpacing: -0.8,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  deltaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  deltaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  deltaText: {
    fontSize: typography.label,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  periodLabel: {
    color: colors.textSecondary,
    fontSize: typography.label,
    fontWeight: '500',
  },
  chartWrap: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.sm,
  },
  selectorWrap: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.lg,
  },
  section: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.xl,
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: typography.subheading,
    fontWeight: '700',
    marginBottom: spacing.md,
  },
  positionCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  positionRight: {
    alignItems: 'flex-end',
  },
  positionPrimary: {
    color: colors.textPrimary,
    fontSize: typography.subheading,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  positionMeta: {
    color: colors.textSecondary,
    fontSize: typography.caption,
    fontWeight: '600',
    marginTop: 3,
    fontVariant: ['tabular-nums'],
  },
  aboutCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  aboutText: {
    color: colors.textSecondary,
    fontSize: typography.body,
    lineHeight: 22,
  },
  tradeBar: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
  tradeBtn: {
    flex: 1,
    borderRadius: radius.pill,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sellBtn: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  tradeBtnDisabled: {
    opacity: 0.45,
  },
  sellBtnText: {
    color: colors.loss,
    fontSize: typography.body,
    fontWeight: '800',
  },
  disabledText: {
    color: colors.textMuted,
  },
  buyBtn: {
    backgroundColor: colors.gain,
  },
  buyBtnText: {
    color: colors.black,
    fontSize: typography.body,
    fontWeight: '800',
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  notFoundTitle: {
    color: colors.textPrimary,
    fontSize: typography.heading,
    fontWeight: '700',
  },
  backFallback: {
    backgroundColor: colors.accent,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
  },
  backFallbackText: {
    color: colors.white,
    fontWeight: '700',
  },
});
