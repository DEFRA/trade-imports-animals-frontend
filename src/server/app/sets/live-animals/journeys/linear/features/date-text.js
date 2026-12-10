import { isBlank } from '../../../../../lib/answered.js'
import { dateTextOf } from '../../../../../shared/kit.js'

export const dayMonthYearText = (value) =>
  isBlank(value) ? null : dateTextOf(value)
