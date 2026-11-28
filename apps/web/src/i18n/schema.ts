import type uk from './locales/uk'

type Widen<T> = T extends string ? string : { [K in keyof T]: Widen<T[K]> }

export type MessageSchema = Widen<typeof uk>
