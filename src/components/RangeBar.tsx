import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../theme/tokens';
import { formatPrice } from '../utils/formatters';

interface RangeBarProps {
  low: number;
  high: number;
  current: number;
  label?: string;
}

const RangeBarComponent = ({
  low,
  high,
  current,
  label = '52-Week Range',
}: RangeBarProps) => {
  const span = high - low;
  const ratio =
    span > 0 ? Math.max(0, Math.min(1, (current - low) / span)) : 0.5;
  const pct = Math.round(ratio * 100);

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.title}>{label}</Text>
        <Text style={styles.percentile}>{pct}% of range</Text>
      </View>

      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%` }]} />
        <View style={[styles.marker, { left: `${pct}%` }]} />
      </View>

      <View style={styles.boundsRow}>
        <Text style={styles.boundValue}>{formatPrice(low)}</Text>
        <Text style={styles.currentValue}>{formatPrice(current)}</Text>
        <Text style={styles.boundValue}>{formatPrice(high)}</Text>
      </View>
    </View>
  );
};

export const RangeBar = memo(RangeBarComponent);

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    color: colors.textSecondary,
    fontSize: typography.caption,
    fontWeight: '600',
  },
  percentile: {
    color: colors.textMuted,
    fontSize: typography.micro,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceElevated,
    position: 'relative',
    justifyContent: 'center',
  },
  fill: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  marker: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.textPrimary,
    borderWidth: 2.5,
    borderColor: colors.accent,
    marginLeft: -7,
  },
  boundsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
  },
  boundValue: {
    color: colors.textSecondary,
    fontSize: typography.caption,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  currentValue: {
    color: colors.textPrimary,
    fontSize: typography.caption,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
