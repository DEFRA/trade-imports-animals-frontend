import { isBlank } from '../../../../lib/answered.js'

export const cellText = (copy, value) =>
  (value ?? '').trim() || copy.notProvided

export const dateText = (copy, value) =>
  isBlank(value)
    ? copy.notProvided
    : `${value.day}/${value.month}/${value.year}`
