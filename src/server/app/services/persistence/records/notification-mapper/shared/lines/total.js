const wholeCountOf = (count) => {
  const wholeNumberText = /^\d+$/
  const text = String(count ?? '').trim()
  return wholeNumberText.test(text) ? BigInt(text) : undefined
}

/**
 * The exact sum of one whole-number field across the lines given, however
 * large.
 *
 * @param {Array<object>} lines - species lines holding the field as typed
 * text or as a saved number. A value that is not a whole number contributes
 * nothing.
 * @param {string} field - the line field to sum.
 * @returns {string | undefined} the sum as decimal digits, or nothing when no
 * line holds a whole number in that field.
 */
export const totalOf = (lines, field) => {
  const wholeCounts = lines
    .map((line) => wholeCountOf(line[field]))
    .filter((count) => count !== undefined)
  if (wholeCounts.length === 0) {
    return undefined
  }
  return wholeCounts.reduce((sum, count) => sum + count, 0n).toString()
}
