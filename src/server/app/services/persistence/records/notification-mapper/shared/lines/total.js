import { exactTotalOf } from '../../../../../../lib/count-total.js'

export const totalOf = (lines, field) =>
  exactTotalOf(lines.map((line) => line[field]))
