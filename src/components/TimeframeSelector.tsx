import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../theme/tokens';
import { Timeframe } from '../types/market';

const TIMEFRAMES: Timeframe[] = ['1D', '1W', '1M', '3M', '1Y', 'ALL'];

interface TimeframeSelectorProps {
  selected: Timeframe;
  onSelect: (timeframe: Timeframe) => void;
  accentColor: string;
}

const TimeframeSelectorComponent = ({
  selected,
  onSelect,
  accentColor,
}: TimeframeSelectorProps) => {
  return (
    <View style={styles.container}>
      {TIMEFRAMES.map(timeframe => {
        const isActive = timeframe === selected;
        return (
          <Pressable
            key={timeframe}
            onPress={() => onSelect(timeframe)}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            style={({ pressed }) => [
              styles.button,
              isActive && { backgroundColor: colors.surfaceElevated },
              pressed && styles.pressed,
            ]}
          >
            <Text
              style={[
                styles.label,
                isActive && styles.labelActive,
                isActive && { color: accentColor },
              ]}
            >
              {timeframe}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

export const TimeframeSelector = memo(TimeframeSelectorComponent);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderSubtle,
  },
  button: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
  },
  pressed: {
    opacity: 0.72,
  },
  label: {
    color: colors.textSecondary,
    fontSize: typography.caption,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  labelActive: {
    fontWeight: '700',
  },
});
