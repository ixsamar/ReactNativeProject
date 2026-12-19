import React, { memo, useCallback, useEffect, useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useMarketStore } from '../store/marketStore';
import { colors, radius, spacing, typography } from '../theme/tokens';
import { formatPercent, formatPrice } from '../utils/formatters';
import { BellIcon, StarIcon } from './Icons';
import { Sparkline } from './Sparkline';

export const STOCK_ROW_HEIGHT = 76;

interface StockRowProps {
  symbol: string;
  onSelect: (symbol: string) => void;
}

const StockRowComponent = ({ symbol, onSelect }: StockRowProps) => {
  const stock = useMarketStore(state => state.stocks[symbol]);
  const isStarred = useMarketStore(state => Boolean(state.watchlist[symbol]));
  const hasActiveAlert = useMarketStore(state =>
    state.alerts.some(
      alert => alert.symbol === symbol && alert.triggeredAt === null,
    ),
  );
  const tickDirection = useMarketStore(
    state => state.tickDirections[symbol] ?? 'flat',
  );
  const toggleWatchlist = useMarketStore(state => state.toggleWatchlist);

  const flashAnim = useRef(new Animated.Value(0)).current;
  const lastUpdatedRef = useRef<number | null>(null);

  useEffect(() => {
    if (!stock || stock.updatedAt === lastUpdatedRef.current) {
      return;
    }
    const hadPrevious = lastUpdatedRef.current !== null;
    lastUpdatedRef.current = stock.updatedAt;

    if (!hadPrevious || tickDirection === 'flat') {
      return;
    }

    flashAnim.setValue(1);
    Animated.timing(flashAnim, {
      toValue: 0,
      duration: 620,
      useNativeDriver: false,
    }).start();
  }, [flashAnim, stock, tickDirection]);

  const handlePress = useCallback(() => {
    onSelect(symbol);
  }, [onSelect, symbol]);

  const handleToggleStar = useCallback(() => {
    toggleWatchlist(symbol);
  }, [symbol, toggleWatchlist]);

  if (!stock) {
    return null;
  }

  const isPositive = stock.change >= 0;
  const badgeBg = isPositive ? colors.gainBg : colors.lossBg;
  const badgeText = isPositive ? colors.gain : colors.loss;

  const flashBg =
    tickDirection === 'up'
      ? colors.gainFlash
      : tickDirection === 'down'
        ? colors.lossFlash
        : 'transparent';

  const animatedPriceBg = flashAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['rgba(0,0,0,0)', flashBg],
  });

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`${stock.name}, ${formatPrice(stock.price)}, ${formatPercent(stock.changePct)}`}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={[styles.avatar, { backgroundColor: stock.badgeColor }]}>
        <Text style={styles.avatarText}>
          {stock.symbol.replace('.', '').slice(0, 2)}
        </Text>
      </View>

      <View style={styles.identity}>
        <View style={styles.symbolLine}>
          <Text style={styles.symbol} numberOfLines={1}>
            {stock.symbol}
          </Text>
          {hasActiveAlert ? (
            <BellIcon size={12} color={colors.star} filled />
          ) : null}
        </View>
        <Text style={styles.name} numberOfLines={1}>
          {stock.name}
        </Text>
      </View>

      <View style={styles.sparkWrap}>
        <Sparkline
          values={stock.sparkline}
          isPositive={isPositive}
          width={62}
          height={26}
        />
      </View>

      <View style={styles.priceColumn}>
        <Animated.View
          style={[styles.pricePill, { backgroundColor: animatedPriceBg }]}
        >
          <Text style={styles.price}>{formatPrice(stock.price)}</Text>
        </Animated.View>
        <View style={[styles.changeBadge, { backgroundColor: badgeBg }]}>
          <Text style={[styles.changeText, { color: badgeText }]}>
            {formatPercent(stock.changePct)}
          </Text>
        </View>
      </View>

      <Pressable
        onPress={handleToggleStar}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={
          isStarred
            ? `Remove ${stock.symbol} from watchlist`
            : `Add ${stock.symbol} to watchlist`
        }
        style={({ pressed }) => [
          styles.starButton,
          pressed && styles.starPressed,
        ]}
      >
        <StarIcon
          size={19}
          color={isStarred ? colors.star : colors.textMuted}
          filled={isStarred}
        />
      </Pressable>
    </Pressable>
  );
};

export const StockRow = memo(StockRowComponent);

const styles = StyleSheet.create({
  row: {
    height: STOCK_ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSubtle,
    backgroundColor: colors.bg,
  },
  rowPressed: {
    backgroundColor: colors.surface,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: {
    color: colors.white,
    fontSize: typography.label,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  identity: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  symbolLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  symbol: {
    color: colors.textPrimary,
    fontSize: typography.subheading,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  name: {
    color: colors.textSecondary,
    fontSize: typography.caption,
    marginTop: 2,
  },
  sparkWrap: {
    marginRight: spacing.md,
    justifyContent: 'center',
  },
  priceColumn: {
    alignItems: 'flex-end',
    minWidth: 86,
  },
  pricePill: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    marginRight: -6,
  },
  price: {
    color: colors.textPrimary,
    fontSize: typography.body,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  changeBadge: {
    marginTop: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  changeText: {
    fontSize: typography.micro,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  starButton: {
    marginLeft: spacing.sm,
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  starPressed: {
    backgroundColor: colors.surfaceElevated,
  },
});
