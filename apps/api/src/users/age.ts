export const MIN_AGE = 18;
export const MAX_AGE = 100;

const RANGES: [number, number | null][] = [
  [18, 24],
  [25, 29],
  [30, 34],
  [35, 39],
  [40, 49],
  [50, 59],
  [60, null],
];

export function parseDateOnly(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function ageOn(birthDate: Date, today: Date = new Date()): number {
  let age = today.getUTCFullYear() - birthDate.getUTCFullYear();
  const birthdayPassed =
    today.getUTCMonth() > birthDate.getUTCMonth() ||
    (today.getUTCMonth() === birthDate.getUTCMonth() &&
      today.getUTCDate() >= birthDate.getUTCDate());

  if (!birthdayPassed) {
    age -= 1;
  }

  return age;
}

export function ageRange(age: number): string | null {
  const range = RANGES.find(
    ([from, to]) => age >= from && (to === null || age <= to),
  );

  if (!range) {
    return null;
  }

  return range[1] === null ? `${range[0]}+` : `${range[0]}-${range[1]}`;
}
