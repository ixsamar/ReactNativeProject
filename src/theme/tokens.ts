export const colors = {
  bg: '#0B0E11',
  surface: '#14191F',
  surfaceElevated: '#1B222B',
  surfaceMuted: '#101419',
  border: '#232B35',
  borderSubtle: '#1A2129',

  textPrimary: '#F3F6FA',
  textSecondary: '#909DAB',
  textMuted: '#5E6B79',

  gain: '#00C896',
  gainBg: 'rgba(0, 200, 150, 0.14)',
  gainFlash: 'rgba(0, 200, 150, 0.20)',

  loss: '#FF5C6C',
  lossBg: 'rgba(255, 92, 108, 0.14)',
  lossFlash: 'rgba(255, 92, 108, 0.20)',

  star: '#F5B73B',
  starBg: 'rgba(245, 183, 59, 0.14)',

  warning: '#F5B73B',
  warningBg: 'rgba(245, 183, 59, 0.14)',

  accent: '#4F8CFF',
  accentBg: 'rgba(79, 140, 255, 0.15)',

  white: '#FFFFFF',
  black: '#000000',
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const typography = {
  title: 28,
  hero: 36,
  heading: 20,
  subheading: 16,
  body: 15,
  label: 13,
  caption: 12,
  micro: 11,
} as const;
