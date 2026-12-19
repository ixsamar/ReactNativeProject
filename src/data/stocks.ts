import { PricePoint, StockProfile, StockQuote, Timeframe } from '../types/market';

export const SEED_STOCKS: StockProfile[] = [
  {
    symbol: 'RELIANCE',
    name: 'Reliance Industries',
    exchange: 'NSE',
    sector: 'Energy & Retail',
    badgeColor: '#25507D',
    description:
      'India’s largest conglomerate spanning oil-to-chemicals, Jio digital telecom, Reliance Retail, and new energy investments.',
    marketCap: 17_250_000_000_000,
    peRatio: 25.4,
    week52High: 1608.8,
    week52Low: 1193.35,
    basePrice: 1274.5,
    previousClose: 1258.2,
    volatility: 0.0024,
    avgVolume: 14_200_000,
  },
  {
    symbol: 'TCS',
    name: 'Tata Consultancy Services',
    exchange: 'NSE',
    sector: 'IT Services',
    badgeColor: '#2D4F8E',
    description:
      'Global IT services, consulting, and business solutions leader serving enterprise clients across banking, retail, and cloud.',
    marketCap: 14_920_000_000_000,
    peRatio: 30.8,
    week52High: 4592.25,
    week52Low: 3591.5,
    basePrice: 4128.8,
    previousClose: 4089.4,
    volatility: 0.0021,
    avgVolume: 2_450_000,
  },
  {
    symbol: 'HDFCBANK',
    name: 'HDFC Bank Ltd.',
    exchange: 'NSE',
    sector: 'Banking',
    badgeColor: '#1E3A6E',
    description:
      'India’s largest private-sector bank offering retail banking, home loans, corporate treasury, and digital payment solutions.',
    marketCap: 13_480_000_000_000,
    peRatio: 19.6,
    week52High: 1880.0,
    week52Low: 1363.55,
    basePrice: 1762.4,
    previousClose: 1775.1,
    volatility: 0.002,
    avgVolume: 16_800_000,
  },
  {
    symbol: 'BHARTIARTL',
    name: 'Bharti Airtel Ltd.',
    exchange: 'NSE',
    sector: 'Telecom',
    badgeColor: '#821E24',
    description:
      'Leading telecommunications provider delivering 5G mobile, broadband fiber, enterprise connectivity, and digital services.',
    marketCap: 9_840_000_000_000,
    peRatio: 52.3,
    week52High: 1779.0,
    week52Low: 1097.6,
    basePrice: 1642.75,
    previousClose: 1618.3,
    volatility: 0.0028,
    avgVolume: 6_300_000,
  },
  {
    symbol: 'ICICIBANK',
    name: 'ICICI Bank Ltd.',
    exchange: 'NSE',
    sector: 'Banking',
    badgeColor: '#7A421E',
    description:
      'Major private banking group providing retail, corporate, insurance, and wealth management services across India.',
    marketCap: 9_160_000_000_000,
    peRatio: 18.9,
    week52High: 1362.35,
    week52Low: 985.5,
    basePrice: 1298.6,
    previousClose: 1284.9,
    volatility: 0.0023,
    avgVolume: 11_900_000,
  },
  {
    symbol: 'INFY',
    name: 'Infosys Ltd.',
    exchange: 'NSE',
    sector: 'IT Services',
    badgeColor: '#214A9C',
    description:
      'Global digital transformation and AI-first consulting company partnering with enterprises in over 50 countries.',
    marketCap: 7_820_000_000_000,
    peRatio: 28.5,
    week52High: 2006.45,
    week52Low: 1358.35,
    basePrice: 1884.2,
    previousClose: 1901.6,
    volatility: 0.0026,
    avgVolume: 7_150_000,
  },
  {
    symbol: 'SBIN',
    name: 'State Bank of India',
    exchange: 'NSE',
    sector: 'Banking',
    badgeColor: '#2B445C',
    description:
      'India’s largest public-sector bank serving millions of retail households, rural markets, and large corporate borrowers.',
    marketCap: 7_560_000_000_000,
    peRatio: 10.7,
    week52High: 912.0,
    week52Low: 600.65,
    basePrice: 846.3,
    previousClose: 834.75,
    volatility: 0.0031,
    avgVolume: 18_400_000,
  },
  {
    symbol: 'ITC',
    name: 'ITC Ltd.',
    exchange: 'NSE',
    sector: 'FMCG',
    badgeColor: '#3B4A5E',
    description:
      'Diversified Indian company with leading positions in FMCG consumer brands, paperboards, packaging, and agri-business.',
    marketCap: 5_980_000_000_000,
    peRatio: 28.9,
    week52High: 528.5,
    week52Low: 399.35,
    basePrice: 478.9,
    previousClose: 482.4,
    volatility: 0.0018,
    avgVolume: 13_600_000,
  },
  {
    symbol: 'LT',
    name: 'Larsen & Toubro',
    exchange: 'NSE',
    sector: 'Infrastructure',
    badgeColor: '#4A3F55',
    description:
      'Engineering, procurement, and construction major building transport corridors, power grids, defense systems, and tech services.',
    marketCap: 5_010_000_000_000,
    peRatio: 36.2,
    week52High: 3963.5,
    week52Low: 3175.05,
    basePrice: 3648.1,
    previousClose: 3602.5,
    volatility: 0.0029,
    avgVolume: 2_820_000,
  },
  {
    symbol: 'MARUTI',
    name: 'Maruti Suzuki India',
    exchange: 'NSE',
    sector: 'Automobiles',
    badgeColor: '#1E5B3A',
    description:
      'India’s largest passenger vehicle manufacturer producing hatchbacks, SUVs, hybrids, and export models.',
    marketCap: 3_610_000_000_000,
    peRatio: 24.8,
    week52High: 13680.0,
    week52Low: 9832.5,
    basePrice: 11482.0,
    previousClose: 11610.5,
    volatility: 0.0025,
    avgVolume: 485_000,
  },
  {
    symbol: 'WIPRO',
    name: 'Wipro Ltd.',
    exchange: 'NSE',
    sector: 'IT Services',
    badgeColor: '#3B4C4F',
    description:
      'Information technology, cloud engineering, and business process services provider supporting global enterprise modernization.',
    marketCap: 3_210_000_000_000,
    peRatio: 26.4,
    week52High: 320.0,
    week52Low: 208.5,
    basePrice: 306.8,
    previousClose: 299.45,
    volatility: 0.0033,
    avgVolume: 12_900_000,
  },
  {
    symbol: 'TATAMOTORS',
    name: 'Tata Motors Ltd.',
    exchange: 'NSE',
    sector: 'Automobiles',
    badgeColor: '#2E3440',
    description:
      'Automotive manufacturer spanning passenger EVs, commercial trucks, buses, and luxury Jaguar Land Rover brands.',
    marketCap: 2_920_000_000_000,
    peRatio: 8.9,
    week52High: 1179.0,
    week52Low: 717.7,
    basePrice: 792.45,
    previousClose: 806.1,
    volatility: 0.0042,
    avgVolume: 15_600_000,
  },
  {
    symbol: 'ADANIENT',
    name: 'Adani Enterprises',
    exchange: 'NSE',
    sector: 'Conglomerate',
    badgeColor: '#752D2D',
    description:
      'Flagship incubator developing airports, data centers, green hydrogen, roads, and mining logistics across India.',
    marketCap: 2_780_000_000_000,
    peRatio: 64.1,
    week52High: 3743.9,
    week52Low: 2025.0,
    basePrice: 2418.6,
    previousClose: 2376.8,
    volatility: 0.0051,
    avgVolume: 2_180_000,
  },
  {
    symbol: 'ZOMATO',
    name: 'Eternal (Zomato)',
    exchange: 'NSE',
    sector: 'Consumer Tech',
    badgeColor: '#7D2832',
    description:
      'Consumer internet platform operating food delivery, Blinkit quick commerce, dining-out discovery, and Hyperpure supply.',
    marketCap: 2_440_000_000_000,
    peRatio: 184.2,
    week52High: 304.7,
    week52Low: 121.6,
    basePrice: 264.15,
    previousClose: 256.4,
    volatility: 0.0049,
    avgVolume: 58_400_000,
  },
];

export const DEFAULT_WATCHLIST_SYMBOLS = ['RELIANCE', 'TCS', 'INFY'];

const createSeededRandom = (seedStr: string) => {
  let state = 1337;
  for (let i = 0; i < seedStr.length; i += 1) {
    state = (state * 31 + seedStr.charCodeAt(i)) % 2147483647;
  }
  if (state <= 0) {
    state += 2147483646;
  }
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
};

const TIMEFRAME_CONFIG: Record<
  Timeframe,
  { points: number; stepMs: number; scaleVol: number; startMultiplier: number }
> = {
  '1D': {
    points: 48,
    stepMs: 10 * 60 * 1000,
    scaleVol: 1.8,
    startMultiplier: 1,
  },
  '1W': {
    points: 56,
    stepMs: 3 * 60 * 60 * 1000,
    scaleVol: 3.4,
    startMultiplier: 0.975,
  },
  '1M': {
    points: 60,
    stepMs: 12 * 60 * 60 * 1000,
    scaleVol: 5.2,
    startMultiplier: 0.935,
  },
  '3M': {
    points: 64,
    stepMs: 34 * 60 * 60 * 1000,
    scaleVol: 7.4,
    startMultiplier: 0.88,
  },
  '1Y': {
    points: 72,
    stepMs: 5 * 24 * 60 * 60 * 1000,
    scaleVol: 11.0,
    startMultiplier: 0.72,
  },
  ALL: {
    points: 80,
    stepMs: 23 * 24 * 60 * 60 * 1000,
    scaleVol: 14.5,
    startMultiplier: 0.42,
  },
};

export const generateHistoricalSeries = (
  profile: StockProfile,
  timeframe: Timeframe,
  currentPrice: number,
  now = Date.now(),
): PricePoint[] => {
  const cfg = TIMEFRAME_CONFIG[timeframe];
  const rand = createSeededRandom(`${profile.symbol}-${timeframe}`);
  const startPrice =
    timeframe === '1D'
      ? profile.previousClose
      : profile.basePrice *
        (cfg.startMultiplier +
          (rand() - 0.35) * (timeframe === 'ALL' ? 0.35 : 0.08));

  const raw: number[] = [startPrice];
  for (let i = 1; i < cfg.points; i += 1) {
    const prev = raw[i - 1];
    const shock = (rand() - 0.49) * 2 * profile.volatility * cfg.scaleVol;
    const next = Math.max(prev * (1 + shock), profile.basePrice * 0.15);
    raw.push(next);
  }

  const endRaw = raw[raw.length - 1];
  const totalDrift = currentPrice - endRaw;

  return raw.map((value, idx) => {
    const progress = idx / Math.max(raw.length - 1, 1);
    const anchored =
      idx === 0
        ? startPrice
        : Math.max(value + totalDrift * Math.pow(progress, 1.15), 0.5);
    const timestamp = now - (raw.length - 1 - idx) * cfg.stepMs;
    return {
      timestamp,
      value: Number(anchored.toFixed(2)),
    };
  });
};

export const createInitialQuotes = (
  now = Date.now(),
): Record<string, StockQuote> => {
  const map: Record<string, StockQuote> = {};

  for (const profile of SEED_STOCKS) {
    const change = profile.basePrice - profile.previousClose;
    const changePct = (change / profile.previousClose) * 100;
    const intraday = generateHistoricalSeries(
      profile,
      '1D',
      profile.basePrice,
      now,
    );
    const sparkline = intraday.slice(-24).map(p => p.value);
    const highs = Math.max(
      profile.basePrice,
      profile.previousClose,
      ...sparkline,
    );
    const lows = Math.min(
      profile.basePrice,
      profile.previousClose,
      ...sparkline,
    );

    map[profile.symbol] = {
      ...profile,
      price: profile.basePrice,
      open: Number(
        (
          profile.previousClose +
          (profile.basePrice - profile.previousClose) * 0.25
        ).toFixed(2),
      ),
      dayHigh: Number(highs.toFixed(2)),
      dayLow: Number(lows.toFixed(2)),
      change: Number(change.toFixed(2)),
      changePct: Number(changePct.toFixed(2)),
      volume: Math.round(profile.avgVolume * 0.62),
      sparkline,
      updatedAt: now,
    };
  }

  return map;
};
