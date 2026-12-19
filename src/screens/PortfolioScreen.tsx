import React, { useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ConnectionPill } from '../components/ConnectionPill';
import { BellIcon, TrashIcon } from '../components/Icons';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { marketSocket } from '../services/marketSocket';
import { useMarketStore } from '../store/marketStore';
import { colors, radius, spacing, typography } from '../theme/tokens';
import {
  calculatePortfolioTotals,
  calculatePositionMetrics,
  PositionMetrics,
} from '../utils/alerts';
import {
  formatPercent,
  formatPrice,
  formatSignedPrice,
} from '../utils/formatters';

type PortfolioNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Portfolio'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export const PortfolioScreen = () => {
  const navigation = useNavigation<PortfolioNavProp>();

  const stocks = useMarketStore(state => state.stocks);
  const cashBalance = useMarketStore(state => state.cashBalance);
  const positions = useMarketStore(state => state.positions);
  const orders = useMarketStore(state => state.orders);
  const alerts = useMarketStore(state => state.alerts);
  const connectionStatus = useMarketStore(state => state.connectionStatus);
  const feedPaused = useMarketStore(state => state.feedPaused);
  const setFeedPaused = useMarketStore(state => state.setFeedPaused);
  const removeAlert = useMarketStore(state => state.removeAlert);
  const clearTriggeredAlerts = useMarketStore(
    state => state.clearTriggeredAlerts,
  );

  const totals = useMemo(
    () => calculatePortfolioTotals(cashBalance, positions, stocks),
    [cashBalance, positions, stocks],
  );

  const positionRows = useMemo(() => {
    const items: PositionMetrics[] = [];
    for (const symbol of Object.keys(positions)) {
      const metrics = calculatePositionMetrics(positions[symbol], stocks[symbol]);
      if (metrics) {
        items.push(metrics);
      }
    }
    return items.sort((a, b) => b.marketValue - a.marketValue);
  }, [positions, stocks]);

  const hasTriggeredAlerts = alerts.some(alert => alert.triggeredAt !== null);
  const pnlPositive = totals.unrealizedPnl >= 0;
  const investedPct =
    totals.totalEquity > 0
      ? Math.round((totals.investedValue / totals.totalEquity) * 100)
      : 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Portfolio</Text>
          <Text style={styles.subtitle}>Paper trading account</Text>
        </View>
        <ConnectionPill
          status={connectionStatus}
          paused={feedPaused}
          onPress={() => setFeedPaused(!feedPaused)}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.equityCard}>
          <Text style={styles.equityLabel}>Total Equity</Text>
          <Text style={styles.equityValue}>
            {formatPrice(totals.totalEquity)}
          </Text>
          <View
            style={[
              styles.pnlPill,
              {
                backgroundColor: pnlPositive ? colors.gainBg : colors.lossBg,
              },
            ]}
          >
            <Text
              style={[
                styles.pnlText,
                { color: pnlPositive ? colors.gain : colors.loss },
              ]}
            >
              {formatSignedPrice(totals.unrealizedPnl)} (
              {formatPercent(totals.unrealizedPnlPct)}) unrealized
            </Text>
          </View>

          <View style={styles.allocationTrack}>
            <View
              style={[styles.allocationFill, { width: `${investedPct}%` }]}
            />
          </View>

          <View style={styles.breakdownRow}>
            <View>
              <Text style={styles.breakdownLabel}>Invested ({investedPct}%)</Text>
              <Text style={styles.breakdownValue}>
                {formatPrice(totals.investedValue)}
              </Text>
            </View>
            <View style={styles.breakdownRight}>
              <Text style={styles.breakdownLabel}>Buying Power</Text>
              <Text style={styles.breakdownValue}>
                {formatPrice(totals.cashBalance)}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Open Positions ({positionRows.length})
          </Text>

          {positionRows.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                No open positions yet. Open any stock to place a paper trade.
              </Text>
            </View>
          ) : (
            <View style={styles.listCard}>
              {positionRows.map((item, idx) => {
                const positive = item.unrealizedPnl >= 0;
                const isLast = idx === positionRows.length - 1;
                return (
                  <Pressable
                    key={item.symbol}
                    onPress={() =>
                      navigation.navigate('StockDetail', {
                        symbol: item.symbol,
                      })
                    }
                    style={({ pressed }) => [
                      styles.listRow,
                      !isLast && styles.rowDivider,
                      pressed && styles.rowPressed,
                    ]}
                  >
                    <View>
                      <Text style={styles.rowSymbol}>{item.symbol}</Text>
                      <Text style={styles.rowMeta}>
                        {item.shares} {item.shares === 1 ? 'share' : 'shares'} ·
                        Avg {formatPrice(item.avgCost)}
                      </Text>
                    </View>
                    <View style={styles.rowRight}>
                      <Text style={styles.rowValue}>
                        {formatPrice(item.marketValue)}
                      </Text>
                      <Text
                        style={[
                          styles.rowDelta,
                          { color: positive ? colors.gain : colors.loss },
                        ]}
                      >
                        {formatSignedPrice(item.unrealizedPnl)} (
                        {formatPercent(item.unrealizedPnlPct)})
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              Price Alerts ({alerts.length})
            </Text>
            {hasTriggeredAlerts ? (
              <Pressable onPress={clearTriggeredAlerts} hitSlop={8}>
                <Text style={styles.clearLink}>Clear triggered</Text>
              </Pressable>
            ) : null}
          </View>

          {alerts.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                No alerts armed. Tap the bell icon on any stock detail view.
              </Text>
            </View>
          ) : (
            <View style={styles.listCard}>
              {alerts.map((alert, idx) => {
                const isLast = idx === alerts.length - 1;
                const triggered = alert.triggeredAt !== null;
                return (
                  <View
                    key={alert.id}
                    style={[styles.listRow, !isLast && styles.rowDivider]}
                  >
                    <Pressable
                      style={styles.alertIdentity}
                      onPress={() =>
                        navigation.navigate('StockDetail', {
                          symbol: alert.symbol,
                        })
                      }
                    >
                      <BellIcon
                        size={16}
                        color={triggered ? colors.gain : colors.star}
                        filled
                      />
                      <View>
                        <Text style={styles.rowSymbol}>
                          {alert.symbol}{' '}
                          {alert.direction === 'above' ? 'above' : 'below'}{' '}
                          {formatPrice(alert.targetPrice)}
                        </Text>
                        <Text
                          style={[
                            styles.rowMeta,
                            {
                              color: triggered ? colors.gain : colors.textMuted,
                            },
                          ]}
                        >
                          {triggered ? 'Triggered' : 'Watching live socket'}
                        </Text>
                      </View>
                    </Pressable>
                    <Pressable
                      onPress={() => removeAlert(alert.id)}
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${alert.symbol} alert`}
                    >
                      <TrashIcon size={16} color={colors.textSecondary} />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          {orders.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                Orders you execute will appear here.
              </Text>
            </View>
          ) : (
            <View style={styles.listCard}>
              {orders.slice(0, 8).map((order, idx) => {
                const isLast = idx === Math.min(orders.length, 8) - 1;
                const isBuy = order.side === 'buy';
                return (
                  <View
                    key={order.id}
                    style={[styles.listRow, !isLast && styles.rowDivider]}
                  >
                    <View>
                      <Text style={styles.rowSymbol}>
                        {isBuy ? 'Bought' : 'Sold'} {order.shares} {order.symbol}
                      </Text>
                      <Text style={styles.rowMeta}>
                        {formatPrice(order.price)} / share ·{' '}
                        {new Date(order.timestamp).toLocaleTimeString('en-IN', {
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.rowValue,
                        { color: isBuy ? colors.textPrimary : colors.gain },
                      ]}
                    >
                      {isBuy ? '-' : '+'}
                      {formatPrice(order.total)}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Feed Diagnostics</Text>
          <View style={styles.diagCard}>
            <View style={styles.diagCopy}>
              <Text style={styles.diagTitle}>Test Socket Reconnect</Text>
              <Text style={styles.diagSubtitle}>
                Simulate a temporary drop to observe backoff recovery.
              </Text>
            </View>
            <Pressable
              onPress={() => marketSocket.simulateDrop()}
              style={({ pressed }) => [
                styles.diagBtn,
                pressed && styles.rowPressed,
              ]}
            >
              <Text style={styles.diagBtnText}>Drop Feed</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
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
  scrollContent: {
    paddingBottom: spacing.xxxl,
  },
  equityCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.xl,
  },
  equityLabel: {
    color: colors.textSecondary,
    fontSize: typography.label,
    fontWeight: '600',
  },
  equityValue: {
    color: colors.textPrimary,
    fontSize: typography.hero,
    fontWeight: '800',
    letterSpacing: -0.8,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  pnlPill: {
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  pnlText: {
    fontSize: typography.caption,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  allocationTrack: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceElevated,
    marginTop: spacing.xl,
    overflow: 'hidden',
  },
  allocationFill: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  breakdownRight: {
    alignItems: 'flex-end',
  },
  breakdownLabel: {
    color: colors.textMuted,
    fontSize: typography.caption,
  },
  breakdownValue: {
    color: colors.textPrimary,
    fontSize: typography.body,
    fontWeight: '700',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  section: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.xxl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: typography.subheading,
    fontWeight: '700',
    marginBottom: spacing.md,
  },
  clearLink: {
    color: colors.accent,
    fontSize: typography.caption,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSubtle,
  },
  rowPressed: {
    opacity: 0.72,
  },
  rowSymbol: {
    color: colors.textPrimary,
    fontSize: typography.body,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  rowMeta: {
    color: colors.textSecondary,
    fontSize: typography.caption,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  rowRight: {
    alignItems: 'flex-end',
  },
  rowValue: {
    color: colors.textPrimary,
    fontSize: typography.body,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  rowDelta: {
    fontSize: typography.caption,
    fontWeight: '600',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  alertIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
    paddingRight: spacing.md,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: typography.label,
    lineHeight: 20,
  },
  diagCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  diagCopy: {
    flex: 1,
  },
  diagTitle: {
    color: colors.textPrimary,
    fontSize: typography.label,
    fontWeight: '700',
  },
  diagSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.caption,
    marginTop: 2,
  },
  diagBtn: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  diagBtnText: {
    color: colors.warning,
    fontSize: typography.caption,
    fontWeight: '700',
  },
});
