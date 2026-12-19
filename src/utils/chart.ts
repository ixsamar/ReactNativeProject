import { PricePoint } from '../types/market';

export interface ChartBounds {
  min: number;
  max: number;
  range: number;
}

export interface ChartPointCoord {
  x: number;
  y: number;
}

export interface SeriesDelta {
  change: number;
  changePct: number;
  isPositive: boolean;
}

export const getChartBounds = (
  values: number[],
  baseline?: number,
): ChartBounds => {
  if (values.length === 0) {
    return { min: 0, max: 1, range: 1 };
  }

  let min = baseline !== undefined ? Math.min(baseline, ...values) : Math.min(...values);
  let max = baseline !== undefined ? Math.max(baseline, ...values) : Math.max(...values);

  if (min === max) {
    const pad = Math.max(Math.abs(min) * 0.02, 1);
    min -= pad;
    max += pad;
  } else {
    const pad = (max - min) * 0.08;
    min -= pad;
    max += pad;
  }

  return { min, max, range: max - min };
};

export const buildChartGeometry = (
  points: PricePoint[],
  width: number,
  height: number,
  verticalPadding = 8,
  baseline?: number,
): {
  coords: ChartPointCoord[];
  linePath: string;
  areaPath: string;
  baselineY: number | null;
  bounds: ChartBounds;
} => {
  if (points.length === 0 || width <= 0 || height <= 0) {
    return {
      coords: [],
      linePath: '',
      areaPath: '',
      baselineY: null,
      bounds: { min: 0, max: 1, range: 1 },
    };
  }

  const values = points.map(p => p.value);
  const bounds = getChartBounds(values, baseline);
  const usableHeight = Math.max(height - verticalPadding * 2, 1);
  const stepX = points.length > 1 ? width / (points.length - 1) : 0;

  const toY = (val: number) =>
    verticalPadding + (1 - (val - bounds.min) / bounds.range) * usableHeight;

  const coords = points.map((p, index) => ({
    x: Number((index * stepX).toFixed(2)),
    y: Number(toY(p.value).toFixed(2)),
  }));

  const linePath = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
    .join(' ');

  const first = coords[0];
  const last = coords[coords.length - 1];
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${last.x} ${height} L ${first.x} ${height} Z`
      : '';

  const baselineY =
    baseline !== undefined ? Number(toY(baseline).toFixed(2)) : null;

  return { coords, linePath, areaPath, baselineY, bounds };
};

export const buildSparklinePoints = (
  values: number[],
  width: number,
  height: number,
  padding = 2,
): string => {
  if (values.length < 2) {
    return '';
  }

  const bounds = getChartBounds(values);
  const usableHeight = Math.max(height - padding * 2, 1);
  const stepX = width / (values.length - 1);

  return values
    .map((val, idx) => {
      const x = (idx * stepX).toFixed(2);
      const y = (
        padding +
        (1 - (val - bounds.min) / bounds.range) * usableHeight
      ).toFixed(2);
      return `${x},${y}`;
    })
    .join(' ');
};

export const getNearestPointIndex = (
  locationX: number,
  width: number,
  pointCount: number,
): number => {
  if (pointCount <= 1 || width <= 0) {
    return 0;
  }
  const clampedX = Math.max(0, Math.min(width, locationX));
  const ratio = clampedX / width;
  return Math.round(ratio * (pointCount - 1));
};

export const computeSeriesDelta = (
  points: PricePoint[],
  referencePrice?: number,
): SeriesDelta => {
  if (points.length === 0) {
    return { change: 0, changePct: 0, isPositive: true };
  }
  const start = referencePrice ?? points[0].value;
  const end = points[points.length - 1].value;
  const change = end - start;
  const changePct = start > 0 ? (change / start) * 100 : 0;
  return {
    change,
    changePct,
    isPositive: change >= 0,
  };
};
