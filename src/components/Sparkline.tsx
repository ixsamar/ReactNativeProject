import React, { memo, useMemo } from 'react';
import Svg, { Polyline } from 'react-native-svg';
import { colors } from '../theme/tokens';
import { buildSparklinePoints } from '../utils/chart';

interface SparklineProps {
  values: number[];
  isPositive: boolean;
  width?: number;
  height?: number;
}

const SparklineComponent = ({
  values,
  isPositive,
  width = 68,
  height = 28,
}: SparklineProps) => {
  const points = useMemo(
    () => buildSparklinePoints(values, width, height, 3),
    [values, width, height],
  );

  if (!points) {
    return null;
  }

  return (
    <Svg width={width} height={height}>
      <Polyline
        points={points}
        fill="none"
        stroke={isPositive ? colors.gain : colors.loss}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};

export const Sparkline = memo(SparklineComponent);
