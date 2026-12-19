import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useMarketStore } from '../store/marketStore';
import { colors, radius, spacing, typography } from '../theme/tokens';
import { AlertDirection } from '../types/market';
import { formatPrice } from '../utils/formatters';
import { CloseIcon, TrashIcon } from './Icons';

const OFFSETS = [-5, -2, 2, 5];

interface AlertModalProps {
  visible: boolean;
  symbol: string;
  onClose: () => void;
}

export const AlertModal = ({ visible, symbol, onClose }: AlertModalProps) => {
  const stock = useMarketStore(state => state.stocks[symbol]);
  const alerts = useMarketStore(state => state.alerts);
  const createAlert = useMarketStore(state => state.createAlert);
  const removeAlert = useMarketStore(state => state.removeAlert);

  const [direction, setDirection] = useState<AlertDirection>('above');
  const [priceText, setPriceText] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible && stock) {
      setDirection('above');
      setPriceText((stock.price * 1.02).toFixed(2));
      setError(null);
    }
  }, [stock, visible]);

  if (!stock) {
    return null;
  }

  const symbolAlerts = alerts.filter(alert => alert.symbol === symbol);

  const handleSave = () => {
    const target = Number(priceText);
    const result = createAlert(symbol, direction, target);
    if (!result.ok) {
      setError(result.error ?? 'Invalid target price.');
      return;
    }
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.dismissArea} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.grabber} />

          <View style={styles.header}>
            <View>
              <Text style={styles.title}>{symbol} Price Alerts</Text>
              <Text style={styles.subtitle}>
                Current price {formatPrice(stock.price)}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close alert sheet"
              style={styles.closeBtn}
            >
              <CloseIcon size={18} color={colors.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.segmented}>
            {(['above', 'below'] as AlertDirection[]).map(option => {
              const active = direction === option;
              return (
                <Pressable
                  key={option}
                  onPress={() => setDirection(option)}
                  style={[
                    styles.segmentBtn,
                    active && styles.segmentBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      active && styles.segmentTextActive,
                    ]}
                  >
                    {option === 'above' ? 'Rises Above' : 'Falls Below'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.inputRow}>
            <Text style={styles.inputLabel}>Target (₹)</Text>
            <TextInput
              value={priceText}
              onChangeText={text => {
                setPriceText(text.replace(/[^0-9.]/g, ''));
                setError(null);
              }}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
          </View>

          <View style={styles.presetsRow}>
            {OFFSETS.map(pct => {
              const suggested = (stock.price * (1 + pct / 100)).toFixed(2);
              return (
                <Pressable
                  key={pct}
                  onPress={() => {
                    setDirection(pct >= 0 ? 'above' : 'below');
                    setPriceText(suggested);
                    setError(null);
                  }}
                  style={styles.presetChip}
                >
                  <Text
                    style={[
                      styles.presetText,
                      { color: pct >= 0 ? colors.gain : colors.loss },
                    ]}
                  >
                    {pct > 0 ? `+${pct}%` : `${pct}%`}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Pressable
            onPress={handleSave}
            style={({ pressed }) => [
              styles.submitBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.submitText}>Arm Alert</Text>
          </Pressable>

          {symbolAlerts.length > 0 ? (
            <View style={styles.existingSection}>
              <Text style={styles.existingTitle}>Alerts for {symbol}</Text>
              {symbolAlerts.map(alert => (
                <View key={alert.id} style={styles.alertItem}>
                  <View>
                    <Text style={styles.alertText}>
                      {alert.direction === 'above' ? 'Above' : 'Below'}{' '}
                      {formatPrice(alert.targetPrice)}
                    </Text>
                    <Text
                      style={[
                        styles.alertMeta,
                        {
                          color: alert.triggeredAt
                            ? colors.gain
                            : colors.textMuted,
                        },
                      ]}
                    >
                      {alert.triggeredAt ? 'Triggered' : 'Watching live feed'}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => removeAlert(alert.id)}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Delete alert"
                  >
                    <TrashIcon size={16} color={colors.textSecondary} />
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.62)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxxl,
  },
  grabber: {
    width: 38,
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  title: {
    color: colors.textPrimary,
    fontSize: typography.heading,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: typography.caption,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  closeBtn: {
    padding: 4,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: 4,
    marginTop: spacing.xl,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: radius.sm,
  },
  segmentBtnActive: {
    backgroundColor: colors.starBg,
  },
  segmentText: {
    color: colors.textSecondary,
    fontSize: typography.label,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: colors.star,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xl,
    paddingBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  inputLabel: {
    color: colors.textSecondary,
    fontSize: typography.body,
    fontWeight: '600',
  },
  input: {
    color: colors.textPrimary,
    fontSize: typography.title,
    fontWeight: '800',
    textAlign: 'right',
    minWidth: 130,
    fontVariant: ['tabular-nums'],
    paddingVertical: 0,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  presetChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: radius.pill,
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  presetText: {
    fontSize: typography.caption,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  errorText: {
    color: colors.loss,
    fontSize: typography.caption,
    fontWeight: '600',
    marginTop: spacing.md,
  },
  submitBtn: {
    marginTop: spacing.xl,
    borderRadius: radius.pill,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: colors.star,
  },
  submitText: {
    color: colors.black,
    fontSize: typography.body,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.85,
  },
  existingSection: {
    marginTop: spacing.xl,
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  existingTitle: {
    color: colors.textMuted,
    fontSize: typography.micro,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  alertItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  alertText: {
    color: colors.textPrimary,
    fontSize: typography.label,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  alertMeta: {
    fontSize: typography.micro,
    marginTop: 1,
  },
});
