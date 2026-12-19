import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMarketStore } from '../store/marketStore';
import { colors, radius, spacing, typography } from '../theme/tokens';
import { BellIcon, CloseIcon } from './Icons';

interface ToastBannerProps {
  onOpenSymbol: (symbol: string) => void;
}

export const ToastBanner = ({ onOpenSymbol }: ToastBannerProps) => {
  const insets = useSafeAreaInsets();
  const toast = useMarketStore(state => state.toast);
  const dismissToast = useMarketStore(state => state.dismissToast);
  const translateY = useRef(new Animated.Value(-120)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!toast) {
      return;
    }

    translateY.setValue(-24);
    opacity.setValue(0);

    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        damping: 18,
        stiffness: 210,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      dismissToast();
    }, 4200);

    return () => {
      clearTimeout(timer);
    };
  }, [dismissToast, opacity, toast, translateY]);

  if (!toast) {
    return null;
  }

  const accent =
    toast.tone === 'gain'
      ? colors.gain
      : toast.tone === 'loss'
        ? colors.loss
        : colors.star;

  const badgeBg =
    toast.tone === 'gain'
      ? colors.gainBg
      : toast.tone === 'loss'
        ? colors.lossBg
        : colors.starBg;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.host,
        {
          top: insets.top + spacing.sm,
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <Pressable
        onPress={() => {
          if (toast.symbol) {
            onOpenSymbol(toast.symbol);
          }
          dismissToast();
        }}
        style={[styles.card, { borderColor: accent }]}
      >
        <View style={[styles.iconWrap, { backgroundColor: badgeBg }]}>
          <BellIcon size={16} color={accent} filled={toast.tone === 'alert'} />
        </View>
        <View style={styles.content}>
          <Text style={styles.title} numberOfLines={1}>
            {toast.title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {toast.subtitle}
          </Text>
        </View>
        <Pressable
          onPress={dismissToast}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Dismiss notification"
          style={styles.closeBtn}
        >
          <CloseIcon size={14} color={colors.textSecondary} />
        </Pressable>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 100,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.md,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 10,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  title: {
    color: colors.textPrimary,
    fontSize: typography.label,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: typography.caption,
    marginTop: 1,
    fontVariant: ['tabular-nums'],
  },
  closeBtn: {
    padding: 4,
  },
});
