const MAX_INTERVALS = 4;
const STEPS = [1, 2, 4, 5, 10, 20] as const;
const DAY = 24 * 60 * 60 * 1000;

export type ValueAxis = { min: number; max: number; step: number; ticks: number[] };

/**
 * Round scale lines around the drawn values (W01: 468k, 472k, 476k, 480k). They label the scale of
 * the drawing only: no tick is a figure of the member, and nothing is calculated from it.
 */
export function valueAxis(values: readonly number[]): ValueAxis {
  const low = Math.min(...values);
  const high = Math.max(...values);
  if (low === high) {
    const step = 10 ** (Math.floor(Math.log10(Math.abs(low) || 1)) - 2);
    return { min: low, max: high, step, ticks: [low] };
  }
  const power = 10 ** Math.floor(Math.log10((high - low) / MAX_INTERVALS));
  const intervals = (step: number) => Math.ceil(high / step) - Math.floor(low / step);
  const step =
    power * (STEPS.find((factor) => intervals(power * factor) <= MAX_INTERVALS) ?? STEPS[5]);
  const first = Math.floor(low / step);
  const ticks = Array.from({ length: intervals(step) + 1 }, (_, index) => (first + index) * step);
  return { min: ticks[0], max: ticks[ticks.length - 1], step, ticks };
}

/** "476k", "1.04M", "−500": as many decimals as the step needs to keep the labels apart. */
export function axisLabel(value: number, { min, max, step }: ValueAxis): string {
  if (value === 0) return '0';
  const largest = Math.max(Math.abs(min), Math.abs(max));
  const [unit, suffix] = largest >= 1e6 ? [1e6, 'M'] : largest >= 1e3 ? [1e3, 'k'] : [1, ''];
  // The small offset absorbs binary rounding, e.g. log10(0.1) slightly below −1.
  const decimals = Math.max(0, Math.ceil(-Math.log10(step / unit) - 1e-9));
  return `${value < 0 ? '−' : ''}${(Math.abs(value) / unit).toFixed(decimals)}${suffix}`;
}

/** Up to five evenly spaced calendar dates, the first and last included. */
export function dateTicks(first: string, last: string): string[] {
  const start = Date.parse(first);
  const days = Math.round((Date.parse(last) - start) / DAY);
  if (!(days > 0)) return [first];
  const intervals = Math.min(4, days);
  return Array.from({ length: intervals + 1 }, (_, index) =>
    new Date(start + Math.round((index * days) / intervals) * DAY).toISOString().slice(0, 10),
  );
}
