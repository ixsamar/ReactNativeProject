import {
  formatCompactNumber,
  formatMarketCap,
  formatPercent,
  formatPrice,
  formatSignedPrice,
  getTimeframeLabel,
} from '../src/utils/formatters';

describe('formatters', () => {
  test('formats standard and sub-rupee prices in INR', () => {
    expect(formatPrice(1274.5)).toBe('₹1,274.50');
    expect(formatPrice(125000)).toBe('₹1,25,000.00');
    expect(formatPrice(0.4521)).toBe('₹0.4521');
    expect(formatPrice(Number.NaN)).toBe('₹0.00');
  });

  test('formats signed rupee price deltas', () => {
    expect(formatSignedPrice(34.5)).toBe('+₹34.50');
    expect(formatSignedPrice(-12.25)).toBe('-₹12.25');
    expect(formatSignedPrice(0)).toBe('₹0.00');
  });

  test('formats percentages with and without signs', () => {
    expect(formatPercent(1.425)).toBe('+1.43%');
    expect(formatPercent(-0.84)).toBe('-0.84%');
    expect(formatPercent(0)).toBe('0.00%');
    expect(formatPercent(-2.5, false)).toBe('2.50%');
  });

  test('formats compact numbers and market caps in Indian units', () => {
    expect(formatCompactNumber(17_250_000_000_000)).toBe('17.25L Cr');
    expect(formatCompactNumber(45_200_000)).toBe('4.52Cr');
    expect(formatCompactNumber(1_250_000)).toBe('12.50L');
    expect(formatCompactNumber(14_500)).toBe('14.5K');
    expect(formatMarketCap(2_440_000_000_000)).toBe('₹2.44L Cr');
  });

  test('maps timeframes to readable labels', () => {
    expect(getTimeframeLabel('1D')).toBe('Today');
    expect(getTimeframeLabel('1W')).toBe('Past week');
    expect(getTimeframeLabel('1Y')).toBe('Past year');
    expect(getTimeframeLabel('ALL')).toBe('5 years');
  });
});
