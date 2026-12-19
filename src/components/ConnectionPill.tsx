import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius, spacing, typography } from '../theme/tokens';
import { ConnectionStatus } from '../types/market';

interface ConnectionPillProps {
  status: ConnectionStatus;
  paused: boolean;
  onPress: () => void;
}

const getStatusMeta = (status: ConnectionStatus, paused: boolean) => {
  if (paused) {
    return {
      label: 'Paused',
      dotColor: colors.textMuted,
      bgColor: colors.surfaceElevated,
      textColor: colors.textSecondary,
      pulse: false,
    };
  }
  switch (status) {
    case 'connected':
      return {
        label: 'Live',
        dotColor: colors.gain,
        bgColor: colors.gainBg,
        textColor: colors.gain,
        pulse: true,
      };
    case 'connecting':
      return {
        label: 'Connecting',
        dotColor: colors.warning,
        bgColor: colors.warningBg,
        textColor: colors.warning,
        pulse: true,
      };
    case 'reconnecting':
      return {
        label: 'Reconnecting',
        dotColor: colors.warning,
        bgColor: colors.warningBg,
        textColor: colors.warning,
        pulse: true,
      };
    case 'disconnected':
    default:
      return {
        label: 'Offline',
        dotColor: colors.loss,
        bgColor: colors.lossBg,
        textColor: colors.loss,
        pulse: false,
      };
  }
};

export const ConnectionPill = ({
  status,
  paused,
  onPress,
}: ConnectionPillProps) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const meta = getStatusMeta(status, paused);

  useEffect(() => {
    if (!meta.pulse) {
      pulseAnim.setValue(1);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.35,
          duration: 850,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 850,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();

    return () => {
      loop.stop();
    };
  }, [meta.pulse, pulseAnim]);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Market feed ${meta.label}. Tap to ${paused ? 'resume' : 'pause'}`}
      style={({ pressed }) => [
        styles.pill,
        { backgroundColor: meta.bgColor },
        pressed && styles.pressed,
      ]}
    >
      <Animated.View
        style={[
          styles.dot,
          { backgroundColor: meta.dotColor, opacity: pulseAnim },
        ]}
      />
      <Text style={[styles.label, { color: meta.textColor }]}>{meta.label}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    gap: 6,
  },
  pressed: {
    opacity: 0.78,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: radius.pill,
  },
  label: {
    fontSize: typography.caption,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
