import { ageOn, ageRange, formatDateOnly, parseDateOnly } from './age.js';

describe('ageOn', () => {
  const today = parseDateOnly('2026-11-28');

  it('counts full years', () => {
    expect(ageOn(parseDateOnly('2000-01-15'), today)).toBe(26);
  });

  it('does not count the year before the birthday', () => {
    expect(ageOn(parseDateOnly('2000-11-29'), today)).toBe(25);
    expect(ageOn(parseDateOnly('2000-11-28'), today)).toBe(26);
  });

  it('handles 29 February', () => {
    expect(
      ageOn(parseDateOnly('2008-02-29'), parseDateOnly('2026-02-28')),
    ).toBe(17);
    expect(
      ageOn(parseDateOnly('2008-02-29'), parseDateOnly('2026-03-01')),
    ).toBe(18);
  });
});

describe('ageRange', () => {
  it.each([
    [18, '18-24'],
    [24, '18-24'],
    [25, '25-29'],
    [39, '35-39'],
    [40, '40-49'],
    [59, '50-59'],
    [60, '60+'],
    [95, '60+'],
  ])('maps %i to %s', (age, range) => {
    expect(ageRange(age)).toBe(range);
  });

  it('returns null for minors', () => {
    expect(ageRange(17)).toBeNull();
  });
});

describe('date only helpers', () => {
  it('round-trips a calendar date without a time zone shift', () => {
    expect(formatDateOnly(parseDateOnly('1999-12-31'))).toBe('1999-12-31');
  });
});
