import { axisLabel, dateTicks, valueAxis } from './value-axis';

const labels = (values: number[]) => {
  const axis = valueAxis(values);
  return axis.ticks.map((tick) => axisLabel(tick, axis));
};

describe('value axis (W01)', () => {
  it('draws the round scale of the W01 frame', () => {
    expect(labels([468_300, 471_000, 478_160.56])).toEqual(['468k', '472k', '476k', '480k']);
  });

  it.each([
    [[0, 0.4]],
    [[12, 1_900]],
    [[999_950, 1_000_020]],
    [[-5_200, 3_100]],
    [[100_000, 100_001]],
  ])('covers %j with at most five distinct labels', (values) => {
    const axis = valueAxis(values);
    const texts = axis.ticks.map((tick) => axisLabel(tick, axis));
    expect(axis.min).toBeLessThanOrEqual(values[0]);
    expect(axis.max).toBeGreaterThanOrEqual(values[1]);
    expect(texts.length).toBeLessThanOrEqual(5);
    expect(new Set(texts).size).toBe(texts.length);
  });

  it('labels a flat history once, and negative values with a true minus sign', () => {
    expect(labels([1234, 1234])).toEqual(['1.23k']);
    expect(labels([0, 0])).toEqual(['0']);
    expect(labels([-4000, 0])[0]).toBe('−4k');
  });

  it('spaces at most five dates evenly and never repeats one', () => {
    expect(dateTicks('2026-09-20', '2026-10-20')).toEqual([
      '2026-09-20',
      '2026-09-28',
      '2026-10-05',
      '2026-10-13',
      '2026-10-20',
    ]);
    expect(dateTicks('2026-10-19', '2026-10-21')).toEqual([
      '2026-10-19',
      '2026-10-20',
      '2026-10-21',
    ]);
    expect(dateTicks('2026-10-20', '2026-10-20')).toEqual(['2026-10-20']);
  });
});
