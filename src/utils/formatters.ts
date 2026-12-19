import { Timeframe } from '../types/market';

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const smallCurrencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});

export const formatPrice = (value: number): string => {
  if (!Number.isFinite(value)) {
    return '₹0.00';
  }
  return value < 1
    ? smallCurrencyFormatter.format(value)
    : currencyFormatter.format(value);
};

export const formatSignedPrice = (value: number): string => {
  if (!Number.isFinite(value) || value === 0) {
    return '₹0.00';
  }
  const sign = value > 0 ? '+' : '-';
  return `${sign}${formatPrice(Math.abs(value))}`;
};

export const formatPercent = (value: number, showSign = true): string => {
  if (!Number.isFinite(value)) {
    return '0.00%';
  }
  const abs = Math.abs(value).toFixed(2);
  if (!showSign || value === 0) {
    return `${abs}%`;
  }
  return `${value > 0 ? '+' : '-'}${abs}%`;
};

export const formatCompactNumber = (value: number): string => {
  if (!Number.isFinite(value)) {
    return '0';
  }
  const abs = Math.abs(value);
  if (abs >= 1e12) {
    return `${(value / 1e12).toFixed(2)}L Cr`;
  }
  if (abs >= 1e7) {
    return `${(value / 1e7).toFixed(2)}Cr`;
  }
  if (abs >= 1e5) {
    return `${(value / 1e5).toFixed(2)}L`;
  }
  if (abs >= 1e3) {
    return `${(value / 1e3).toFixed(1)}K`;
  }
  return String(Math.round(value));
};

export const formatMarketCap = (value: number): string => {
  return `₹${formatCompactNumber(value)}`;
};

export const formatTimestamp = (
  timestamp: number,
  timeframe: Timeframe,
): string => {
  const date = new Date(timestamp);

  if (timeframe === '1D') {
    return date.toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  if (timeframe === '1W') {
    return date.toLocaleDateString('en-IN', {
      weekday: 'short',
      hour: 'numeric',
    });
  }

  if (timeframe === '1M' || timeframe === '3M') {
    return date.toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric',
    });
  }

  return date.toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
  });
};

export const formatRelativeClock = (timestamp: number | null): string => {
  if (!timestamp) {
    return 'Waiting for feed';
  }
  return new Date(timestamp).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
};

export const getTimeframeLabel = (timeframe: Timeframe): string => {
  switch (timeframe) {
    case '1D':
      return 'Today';
    case '1W':
      return 'Past week';
    case '1M':
      return 'Past month';
    case '3M':
      return 'Past 3 months';
    case '1Y':
      return 'Past year';
    case 'ALL':
      return '5 years';
  }
};
