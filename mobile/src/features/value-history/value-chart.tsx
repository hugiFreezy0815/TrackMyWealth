import { useId } from 'react';
import { useIntl } from 'react-intl';
import { Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import type { components } from '@/api/schema';
import { amountTexts } from '@/components/shared/amount';
import { Spacing, TypeScale } from '@/constants/theme';
import { formatDate, formatDayMonth } from '@/format/date';
import { msg, InfoText } from '@/features/overview/overview-text';
import { useTheme } from '@/hooks/use-theme';
import { axisLabel, dateTicks, valueAxis } from './value-axis';

export type ValueHistory = components['schemas']['ValueHistoryResponse'];

const width = 360;
const height = 120;
const padding = 5;
/** M03 and W01 chart heights. The drawing is stretched to them; its strokes are not. */
const COMPACT_HEIGHT = 130;
const AXES_HEIGHT = 240;
const AXIS_WIDTH = 48;
/** Average width of a character in an axis label, as a share of the font size. */
const AXIS_CHARACTER_WIDTH = 0.65;

function yFor(value: number, { min, max }: { min: number; max: number }) {
  return max === min
    ? height / 2
    : height - padding - ((value - min) / (max - min)) * (height - 2 * padding);
}

/**
 * Convert server values to drawing coordinates only. Labels use the original decimal strings.
 * `domain` is the value range of the axis; without one the values fill the whole height.
 */
export function chartPoints(
  points: ValueHistory['points'],
  domain?: (values: number[]) => { min: number; max: number },
) {
  const samples = points.flatMap((point) => {
    if (
      typeof point?.date !== 'string' ||
      typeof point.value !== 'string' ||
      !/^-?\d+(?:\.\d+)?$/.test(point.value)
    )
      return [];
    const time = Date.parse(point.date);
    const value = Number(point.value);
    return Number.isFinite(time) && Number.isFinite(value) ? [{ point, time, value }] : [];
  });
  if (samples.length === 0) return [];
  const first = samples[0].time;
  const last = samples[samples.length - 1].time;
  const values = samples.map(({ value }) => value);
  const range = domain?.(values) ?? { min: Math.min(...values), max: Math.max(...values) };
  return samples.map(({ point, time, value }) => ({
    point,
    x:
      last === first
        ? width / 2
        : padding + ((time - first) / (last - first)) * (width - 2 * padding),
    y: yFor(value, range),
  }));
}

export function ValueLine({
  coordinates,
  color,
  markEnd = false,
  filled = false,
  chartHeight = height,
}: {
  coordinates: ReturnType<typeof chartPoints>;
  color: string;
  markEnd?: boolean;
  /** Fades the area below the line and marks the start value with a dashed line (M03, W01). */
  filled?: boolean;
  chartHeight?: number;
}) {
  const theme = useTheme();
  // React's ids can contain characters that end a url(#…) reference.
  const gradient = `chart-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const area = filled && coordinates.length > 1;
  const first = coordinates[0];
  const last = coordinates[coordinates.length - 1];
  const areaPath = area
    ? `M${first.x} ${height}${coordinates.map(({ x, y }) => `L${x} ${y}`).join('')}L${last.x} ${height}Z`
    : '';
  const baselinePath = area ? `M0 ${first.y}H${width}` : '';
  const areaFill = `url(#${gradient})`;
  const marker = coordinates.length === 1 || markEnd ? coordinates.at(-1) : undefined;
  return (
    <Svg
      width="100%"
      height={chartHeight}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
    >
      {area ? (
        <>
          <Defs>
            <LinearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0.22} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path testID="chart-area" d={areaPath} fill={areaFill} />
          <Path
            testID="chart-baseline"
            d={baselinePath}
            stroke={theme.borderStrong}
            strokeWidth={1}
            strokeDasharray="4 4"
            vectorEffect="non-scaling-stroke"
          />
        </>
      ) : null}
      {coordinates.slice(1).map((end, index) => {
        const start = coordinates[index];
        const estimated = start.point.estimated || end.point.estimated;
        return (
          <Line
            // The index keeps keys unique even if the server repeats a date.
            key={`${index}-${end.point.date}`}
            x1={start.x}
            y1={start.y}
            x2={end.x}
            y2={end.y}
            stroke={color}
            strokeWidth={2}
            // Round caps would fill the gaps between the dashes.
            strokeLinecap={estimated ? 'butt' : 'round'}
            vectorEffect="non-scaling-stroke"
            strokeDasharray={estimated ? '4 3' : undefined}
          />
        );
      })}
      {marker ? <Circle cx={marker.x} cy={marker.y} r={3} fill={color} /> : null}
    </Svg>
  );
}

export function ValueChart({
  data,
  hidden,
  axes = false,
}: {
  data: ValueHistory;
  hidden: boolean;
  /** W01: value and date labels along the chart. Hidden amounts remove them. */
  axes?: boolean;
}) {
  const intl = useIntl();
  const theme = useTheme();
  const { fontScale } = useWindowDimensions();
  const coordinates = chartPoints(data.points, axes ? valueAxis : undefined);
  if (!coordinates.length) return <InfoText>{msg(intl, 'history.empty')}</InfoText>;

  const first = coordinates[0];
  const last = coordinates[coordinates.length - 1];
  const axis =
    axes && !hidden ? valueAxis(coordinates.map(({ point }) => Number(point.value))) : null;
  const axisText = { ...TypeScale.caption, color: theme.textSecondary };
  // A large value that barely changes needs long labels ("1.07934M").
  const longestLabel = Math.max(
    0,
    ...(axis?.ticks.map((tick) => axisLabel(tick, axis).length) ?? []),
  );
  const axisWidth = Math.max(
    AXIS_WIDTH,
    Math.ceil(longestLabel * AXIS_CHARACTER_WIDTH * axisText.fontSize * (fontScale || 1)) +
      Spacing.two,
  );
  const date = (point: typeof first.point) => formatDate(point.date, intl.locale);
  const start = date(first.point);
  const end = date(last.point);
  const amount = (value: string, signRole?: 'change') =>
    amountTexts(intl, { value, currency: data.currency, signRole }).label;
  const estimated = coordinates.some(({ point }) => point.estimated);
  const label = hidden
    ? msg(intl, 'history.chartHidden')
    : msg(intl, 'history.chartSummary', {
        start,
        end,
        startValue: amount(first.point.value),
        endValue: amount(last.point.value),
        change: amount(data.change.amount, 'change'),
      });

  return (
    <>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={
          estimated ? msg(intl, 'history.chartEstimated', { chart: label }) : label
        }
      >
        <View
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <View style={{ flexDirection: 'row' }}>
            {axis ? (
              <View testID="chart-value-axis" style={{ width: axisWidth }}>
                {axis.ticks.map((tick) => (
                  <Text
                    key={tick}
                    numberOfLines={1}
                    style={{
                      ...axisText,
                      position: 'absolute',
                      top: (yFor(tick, axis) / height) * AXES_HEIGHT - axisText.lineHeight / 2,
                    }}
                  >
                    {axisLabel(tick, axis)}
                  </Text>
                ))}
              </View>
            ) : null}
            <View style={{ flex: 1, minWidth: 0 }}>
              <ValueLine
                coordinates={coordinates}
                color={theme.chart1}
                filled
                chartHeight={axes ? AXES_HEIGHT : COMPACT_HEIGHT}
              />
            </View>
          </View>
          {axis ? (
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                marginLeft: axisWidth,
                marginTop: Spacing.two,
              }}
            >
              {dateTicks(first.point.date, last.point.date).map((tick) => (
                <Text key={tick} style={axisText}>
                  {/* A period that crosses a year names it. */}
                  {first.point.date.slice(0, 4) === last.point.date.slice(0, 4)
                    ? formatDayMonth(tick, intl.locale)
                    : formatDate(tick, intl.locale)}
                </Text>
              ))}
            </View>
          ) : null}
        </View>
      </View>
      {estimated ? <InfoText>{msg(intl, 'history.estimated')}</InfoText> : null}
    </>
  );
}
