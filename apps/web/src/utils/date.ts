export const MIN_AGE = 18
export const MAX_AGE = 100

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/

export function toDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function isRealDate(value: string): boolean {
  if (!DATE_ONLY.test(value)) {
    return false
  }

  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.getTime()) && toDateOnly(date) === value
}

export function ageOn(birthDate: string, today: Date = new Date()): number {
  const birth = new Date(`${birthDate}T00:00:00.000Z`)
  const age = today.getUTCFullYear() - birth.getUTCFullYear()
  const birthdayPassed =
    today.getUTCMonth() > birth.getUTCMonth() ||
    (today.getUTCMonth() === birth.getUTCMonth() && today.getUTCDate() >= birth.getUTCDate())

  return birthdayPassed ? age : age - 1
}

export function yearsAgo(years: number, today: Date = new Date()): string {
  const date = new Date(
    Date.UTC(today.getUTCFullYear() - years, today.getUTCMonth(), today.getUTCDate()),
  )
  return toDateOnly(date)
}
