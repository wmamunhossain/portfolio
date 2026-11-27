import { formatDuration, formatMonth, formatRange, monthsBetween } from './dates';

describe('dates', () => {
  it('formats a year-month as a short month and year', () => {
    expect(formatMonth('2022-08')).toBe('Aug 2022');
    expect(formatMonth('2016-11')).toBe('Nov 2016');
  });

  it('counts months inclusively, like LinkedIn', () => {
    expect(monthsBetween('2019-02', '2022-07')).toBe(42);
    expect(monthsBetween('2016-11', '2019-01')).toBe(27);
    expect(monthsBetween('2024-05', '2024-05')).toBe(1);
  });

  it('counts an open-ended role up to the given date', () => {
    expect(monthsBetween('2022-08', undefined, new Date(2026, 10, 28))).toBe(52);
  });

  it('never returns less than one month', () => {
    expect(monthsBetween('2025-06', '2025-01')).toBe(1);
  });

  it('formats durations in years and months', () => {
    expect(formatDuration(52)).toBe('4 yr 4 mo');
    expect(formatDuration(24)).toBe('2 yr');
    expect(formatDuration(5)).toBe('5 mo');
  });

  it('formats ranges, using Present for an open end', () => {
    expect(formatRange('2019-02', '2022-07')).toBe('Feb 2019 – Jul 2022');
    expect(formatRange('2022-08')).toBe('Aug 2022 – Present');
  });
});
