import { exactTotalOf } from '../../../../../../lib/exact-total.js'

export const totalOf = (lines, field) => {
  const total = exactTotalOf(lines.map((line) => line[field]))
  return total === undefined ? undefined : Number(total)
}
