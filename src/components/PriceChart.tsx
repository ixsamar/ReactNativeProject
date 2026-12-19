import React, { useMemo, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  PanResponder,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { colors, spacing, typography } from '../theme/tokens';
import { PricePoint } from '../types/market';
import { buildChartGeometry, getNearestPointIndex } from '../utils/chart';
import { formatPrice } from '../utils/formatters';

interface PriceChartProps {
  points: PricePoint[];
  height?: number;
  isPositive: boolean;
  baseline?: number;
  onScrub?: (point: PricePoint | null) => void;
}

export const PriceChart = ({
  points,
  height = 230,
  isPositive,
  baseline,
  onScrub,
}: PriceChartProps) => {
  const [chartWidth, setChartWidth] = useState(0);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const widthRef = useRef(0);
  const pointsRef = useRef(points);
  const onScrubRef = useRef(onScrub);
  widthRef.current = chartWidth;
  pointsRef.current = points;
  onScrubRef.current = onScrub;

  const lineColor = isPositive ? colors.gain : colors.loss;

  const geometry = useMemo(
    () => buildChartGeometry(points, chartWidth, height, 18, baseline),
    [points, chartWidth, height, baseline],
  );

  const seriesExtremes = useMemo(() => {
    if (points.length === 0) {
      return { low: 0, high: 0 };
    }
    let low = points[0].value;
    let high = points[0].value;
    for (const point of points) {
      if (point.value < low) {
        low = point.value;
      }
      if (point.value > high) {
        high = point.value;
      }
    }
    return { low, high };
  }, [points]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dx) >= Math.abs(gesture.dy),
        onPanResponderGrant: event => {
          const idx = getNearestPointIndex(
            event.nativeEvent.locationX,
            widthRef.current,
            pointsRef.current.length,
          );
          setActiveIndex(idx);
          onScrubRef.current?.(pointsRef.current[idx] ?? null);
        },
        onPanResponderMove: event => {
          const idx = getNearestPointIndex(
            event.nativeEvent.locationX,
            widthRef.current,
            pointsRef.current.length,
          );
          setActiveIndex(idx);
          onScrubRef.current?.(pointsRef.current[idx] ?? null);
        },
        onPanResponderRelease: () => {
          setActiveIndex(null);
          onScrubRef.current?.(null);
        },
        onPanResponderTerminate: () => {
          setActiveIndex(null);
          onScrubRef.current?.(null);
        },
      }),
    [],
  );

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    if (nextWidth !== chartWidth) {
      setChartWidth(nextWidth);
    }
  };

  const activeCoord =
    activeIndex !== null ? geometry.coords[activeIndex] ?? null : null;
  const lastCoord =
    geometry.coords.length > 0
      ? geometry.coords[geometry.coords.length - 1]
      : null;

  return (
    <View>
      <View
        style={[styles.canvas, { height }]}
        onLayout={handleLayout}
        {...panResponder.panHandlers}
      >
        {chartWidth > 0 && geometry.linePath ? (
          <Svg width={chartWidth} height={height}>
            <Defs>
              <LinearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={lineColor} stopOpacity="0.28" />
                <Stop offset="95%" stopColor={lineColor} stopOpacity="0.0" />
              </LinearGradient>
            </Defs>

            {geometry.baselineY !== null ? (
              <Line
                x1={0}
                y1={geometry.baselineY}
                x2={chartWidth}
                y2={geometry.baselineY}
                stroke={colors.textMuted}
                strokeWidth={1}
                strokeDasharray="4,5"
                strokeOpacity={0.55}
              />
            ) : null}

            <Path d={geometry.areaPath} fill="url(#areaGradient)" />

            <Path
              d={geometry.linePath}
              fill="none"
              stroke={lineColor}
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {activeCoord ? (
              <>
                <Line
                  x1={activeCoord.x}
                  y1={0}
                  x2={activeCoord.x}
                  y2={height}
                  stroke={colors.textSecondary}
                  strokeWidth={1}
                  strokeDasharray="3,4"
                  strokeOpacity={0.7}
                />
                <Circle
                  cx={activeCoord.x}
                  cy={activeCoord.y}
                  r={7}
                  fill={lineColor}
                  fillOpacity={0.25}
                />
                <Circle
                  cx={activeCoord.x}
                  cy={activeCoord.y}
                  r={4}
                  fill={lineColor}
                  stroke={colors.bg}
                  strokeWidth={2}
                />
              </>
            ) : lastCoord ? (
              <>
                <Circle
                  cx={lastCoord.x}
                  cy={lastCoord.y}
                  r={6}
                  fill={lineColor}
                  fillOpacity={0.24}
                />
                <Circle cx={lastCoord.x} cy={lastCoord.y} r={3.5} fill={lineColor} />
              </>
            ) : null}
          </Svg>
        ) : null}
      </View>

      <View style={styles.rangeRow}>
        <Text style={styles.rangeLabel}>
          Low {formatPrice(seriesExtremes.low)}
        </Text>
        <Text style={styles.hintLabel}>Drag chart to inspect</Text>
        <Text style={styles.rangeLabel}>
          High {formatPrice(seriesExtremes.high)}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  canvas: {
    width: '100%',
    justifyContent: 'center',
  },
  rangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xxs,
  },
  rangeLabel: {
    color: colors.textMuted,
    fontSize: typography.micro,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  hintLabel: {
    color: colors.textMuted,
    fontSize: typography.micro,
    opacity: 0.75,
  },
});
