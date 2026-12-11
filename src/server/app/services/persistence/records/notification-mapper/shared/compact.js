import { isAnswered } from '../../../../../lib/answered.js'

export const compact = (source) =>
  Object.fromEntries(
    Object.entries(source).filter(([, value]) => value !== undefined)
  )

export const orUndefined = (obj) => (Object.keys(obj).length ? obj : undefined)

export const unlessBlank = (value) => (isAnswered(value) ? value : undefined)
