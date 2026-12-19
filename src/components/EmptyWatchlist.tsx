import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../theme/tokens';
import { StarIcon } from './Icons';

interface EmptyWatchlistProps {
  onBrowseMarkets: () => void;
}

export const EmptyWatchlist = ({ onBrowseMarkets }: EmptyWatchlistProps) => (
  <View style={styles.container}>
    <View style={styles.iconCircle}>
      <StarIcon size={28} color={colors.star} />
    </View>
    <Text style={styles.title}>No starred stocks yet</Text>
    <Text style={styles.subtitle}>
      Tap the star on any stock to keep an eye on live moves and quick chart
      access here.
    </Text>
    <Pressable
      onPress={onBrowseMarkets}
      accessibilityRole="button"
      style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
    >
      <Text style={styles.ctaText}>Browse Markets</Text>
    </Pressable>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxxl,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    backgroundColor: colors.starBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    color: colors.textPrimary,
    fontSize: typography.heading,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: typography.body,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.xxl,
  },
  cta: {
    backgroundColor: colors.accent,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
  },
  ctaPressed: {
    opacity: 0.85,
  },
  ctaText: {
    color: colors.white,
    fontSize: typography.body,
    fontWeight: '700',
  },
});
