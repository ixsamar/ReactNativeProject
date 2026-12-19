import {
  buildChartGeometry,
  buildSparklinePoints,
  computeSeriesDelta,
  getChartBounds,
  getNearestPointIndex,
} from '../src/utils/chart';

describe('chart helpers', () => {
  test('computes padded bounds for flat and variable series', () => {
    const flat = getChartBounds([100, 100, 100]);
    expect(flat.min).toBeLessThan(100);
    expect(flat.max).toBeGreaterThan(100);

    const variable = getChartBounds([90, 110], 80);
    expect(variable.min).toBeLessThan(80);
    expect(variable.max).toBeGreaterThan(110);
  });

  test('builds valid SVG line, area, and baseline geometry', () => {
    const result = buildChartGeometry(
      [
        { timestamp: 1, value: 100 },
        { timestamp: 2, value: 105 },
        { timestamp: 3, value: 110 },
      ],
      300,
      200,
      10,
      102,
    );

    expect(result.coords).toHaveLength(3);
    expect(result.linePath.startsWith('M ')).toBe(true);
    expect(result.areaPath.endsWith('Z')).toBe(true);
    expect(result.baselineY).not.toBeNull();
  });

  test('builds sparkline points and handles short series', () => {
    expect(buildSparklinePoints([10], 60, 24)).toBe('');
    const points = buildSparklinePoints([10, 12, 11, 14], 60, 24);
    expect(points.split(' ')).toHaveLength(4);
  });

  test('clamps touch scrub lookup within valid range', () => {
    expect(getNearestPointIndex(-50, 200, 10)).toBe(0);
    expect(getNearestPointIndex(500, 200, 10)).toBe(9);
    expect(getNearestPointIndex(100, 200, 11)).toBe(5);
  });

  test('computes series delta against explicit or start reference', () => {
    const delta = computeSeriesDelta([
      { timestamp: 1, value: 100 },
      { timestamp: 2, value: 110 },
    ]);
    expect(delta.change).toBeCloseTo(10);
    expect(delta.changePct).toBeCloseTo(10);
    expect(delta.isPositive).toBe(true);

    const negative = computeSeriesDelta(
      [
        { timestamp: 1, value: 100 },
        { timestamp: 2, value: 95 },
      ],
      100,
    );
    expect(negative.change).toBeCloseTo(-5);
    expect(negative.isPositive).toBe(false);
  });
});
