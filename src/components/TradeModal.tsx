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
import { OrderSide } from '../types/market';
import { formatPrice } from '../utils/formatters';
import { CloseIcon } from './Icons';

const QUICK_SHARES = [1, 5, 10, 25];

interface TradeModalProps {
  visible: boolean;
  symbol: string;
  initialSide: OrderSide;
  onClose: () => void;
}

export const TradeModal = ({
  visible,
  symbol,
  initialSide,
  onClose,
}: TradeModalProps) => {
  const [side, setSide] = useState<OrderSide>(initialSide);
  const [sharesText, setSharesText] = useState('5');
  const [error, setError] = useState<string | null>(null);

  const stock = useMarketStore(state => state.stocks[symbol]);
  const cashBalance = useMarketStore(state => state.cashBalance);
  const position = useMarketStore(state => state.positions[symbol]);
  const placeOrder = useMarketStore(state => state.placeOrder);

  useEffect(() => {
    if (visible) {
      setSide(initialSide);
      setSharesText(initialSide === 'sell' && position ? '1' : '5');
      setError(null);
    }
  }, [initialSide, position, visible]);

  if (!stock) {
    return null;
  }

  const parsedShares = parseInt(sharesText, 10);
  const validShares =
    Number.isFinite(parsedShares) && parsedShares > 0 ? parsedShares : 0;
  const estimatedTotal = validShares * stock.price;
  const ownedShares = position?.shares ?? 0;
  const accent = side === 'buy' ? colors.gain : colors.loss;

  const handleSubmit = () => {
    const result = placeOrder(symbol, side, validShares);
    if (!result.ok) {
      setError(result.error ?? 'Could not place order.');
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
              <Text style={styles.title}>Trade {symbol}</Text>
              <Text style={styles.subtitle}>
                Market price {formatPrice(stock.price)} · Paper order
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close trade sheet"
              style={styles.closeBtn}
            >
              <CloseIcon size={18} color={colors.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.segmented}>
            {(['buy', 'sell'] as OrderSide[]).map(option => {
              const active = side === option;
              return (
                <Pressable
                  key={option}
                  onPress={() => {
                    setSide(option);
                    setError(null);
                  }}
                  style={[
                    styles.segmentBtn,
                    active && {
                      backgroundColor:
                        option === 'buy' ? colors.gainBg : colors.lossBg,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      active && {
                        color: option === 'buy' ? colors.gain : colors.loss,
                      },
                    ]}
                  >
                    {option === 'buy' ? 'Buy' : 'Sell'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.inputRow}>
            <Text style={styles.inputLabel}>Shares</Text>
            <TextInput
              value={sharesText}
              onChangeText={text => {
                setSharesText(text.replace(/[^0-9]/g, ''));
                setError(null);
              }}
              keyboardType="number-pad"
              placeholder="0"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
          </View>

          <View style={styles.presetsRow}>
            {QUICK_SHARES.map(qty => (
              <Pressable
                key={qty}
                onPress={() => {
                  setSharesText(String(qty));
                  setError(null);
                }}
                style={styles.presetChip}
              >
                <Text style={styles.presetText}>{qty}</Text>
              </Pressable>
            ))}
            {side === 'sell' && ownedShares > 0 ? (
              <Pressable
                onPress={() => {
                  setSharesText(String(ownedShares));
                  setError(null);
                }}
                style={styles.presetChip}
              >
                <Text style={styles.presetText}>Max ({ownedShares})</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={styles.summaryBox}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>
                {side === 'buy' ? 'Buying Power' : 'Shares Owned'}
              </Text>
              <Text style={styles.summaryValue}>
                {side === 'buy'
                  ? formatPrice(cashBalance)
                  : `${ownedShares} ${ownedShares === 1 ? 'share' : 'shares'}`}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Estimated Total</Text>
              <Text style={styles.totalValue}>
                {formatPrice(estimatedTotal)}
              </Text>
            </View>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Pressable
            onPress={handleSubmit}
            style={({ pressed }) => [
              styles.submitBtn,
              { backgroundColor: accent },
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.submitText}>
              {side === 'buy' ? 'Confirm Buy' : 'Confirm Sell'} · {validShares}{' '}
              {validShares === 1 ? 'share' : 'shares'}
            </Text>
          </Pressable>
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
  segmentText: {
    color: colors.textSecondary,
    fontSize: typography.body,
    fontWeight: '700',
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
    minWidth: 110,
    fontVariant: ['tabular-nums'],
    paddingVertical: 0,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    flexWrap: 'wrap',
  },
  presetChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  presetText: {
    color: colors.textPrimary,
    fontSize: typography.caption,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  summaryBox: {
    marginTop: spacing.xl,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    color: colors.textSecondary,
    fontSize: typography.label,
  },
  summaryValue: {
    color: colors.textPrimary,
    fontSize: typography.label,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  totalValue: {
    color: colors.textPrimary,
    fontSize: typography.subheading,
    fontWeight: '800',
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
    paddingVertical: 15,
    alignItems: 'center',
  },
  submitText: {
    color: colors.black,
    fontSize: typography.body,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.85,
  },
});
