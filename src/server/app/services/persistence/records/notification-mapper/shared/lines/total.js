import { exactTotalOf } from './count-total.js'

export const totalOf = (lines, field) =>
  exactTotalOf(lines.map((line) => line[field]))
