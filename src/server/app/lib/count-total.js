const wholeCountOf = (count) => {
  const wholeNumberText = /^\d+$/
  const text = String(count ?? '').trim()
  return wholeNumberText.test(text) ? BigInt(text) : undefined
}

/**
 * The exact sum of the whole-number counts given, however large.
 *
 * @param {Array<string | number | undefined>} counts - typed counts or counts
 * saved as numbers. One that is not a whole number contributes nothing.
 * @returns {string | undefined} the sum as decimal digits, or nothing when no
 * count is a whole number.
 */
export const exactTotalOf = (counts) => {
  const wholeCounts = counts
    .map(wholeCountOf)
    .filter((count) => count !== undefined)
  if (wholeCounts.length === 0) {
    return undefined
  }
  const emptySum = BigInt('0')
  return wholeCounts.reduce((sum, count) => sum + count, emptySum).toString()
}
