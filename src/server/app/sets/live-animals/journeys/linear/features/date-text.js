import { isBlank } from '../../../../../lib/answered.js'

export const dayMonthYearText = (value) =>
  isBlank(value) ? null : `${value.day}/${value.month}/${value.year}`
