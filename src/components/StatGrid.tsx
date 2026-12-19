import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../theme/tokens';

export interface StatItem {
  label: string;
  value: string;
}

interface StatGridProps {
  items: StatItem[];
}

const StatGridComponent = ({ items }: StatGridProps) => {
  return (
    <View style={styles.card}>
      {items.map((item, index) => {
        const isLastRow = index >= items.length - 2 && items.length % 2 === 0;
        const isLeftColumn = index % 2 === 0;
        return (
          <View
            key={item.label}
            style={[
              styles.cell,
              isLeftColumn && styles.leftCell,
              !isLastRow && styles.rowBorder,
            ]}
          >
            <Text style={styles.label}>{item.label}</Text>
            <Text style={styles.value}>{item.value}</Text>
          </View>
        );
      })}
    </View>
  );
};

export const StatGrid = memo(StatGridComponent);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  cell: {
    width: '50%',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  leftCell: {
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: colors.borderSubtle,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSubtle,
  },
  label: {
    color: colors.textMuted,
    fontSize: typography.caption,
    fontWeight: '500',
  },
  value: {
    color: colors.textPrimary,
    fontSize: typography.body,
    fontWeight: '700',
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
});
