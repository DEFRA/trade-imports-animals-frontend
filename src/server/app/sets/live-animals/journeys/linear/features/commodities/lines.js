import * as state from '../../../../../../engine/index.js'
import { isBlank } from '../../../../../../lib/answered.js'
import { identifiedCommodityCodes } from '../../../../services/commodities/index.js'

export const linesOf = (answers, evaluation) =>
  state.collectionView(answers, ['commodityLines'], evaluation)

export const hasAnyCommodityLine = (answers, evaluation) =>
  linesOf(answers, evaluation).length > 0

export const hasAnimalCount = ({ entry }) =>
  !isBlank(entry.numberOfAnimalsQuantity)

const countOf = (value) => {
  const count = Number((value ?? '').toString().trim())
  return Number.isFinite(count) ? count : 0
}

const animalCountOf = ({ entry }) => countOf(entry.numberOfAnimalsQuantity)

/**
 * The total of a notification's animal counts across the lines given,
 * counting only the lines whose count is answered and reading a count that
 * is not a number as no contribution.
 *
 * @param {object[]} lines - commodity lines, as {@link linesOf} returns.
 * @returns {number|undefined} the total, or nothing when no line carries an
 * answered count.
 */
export const totalAnimalCount = (lines) => {
  const countedLines = lines.filter(hasAnimalCount)
  return countedLines.length === 0
    ? undefined
    : countedLines.reduce((total, line) => total + animalCountOf(line), 0)
}

const hasPackageCount = ({ entry }) => !isBlank(entry.numberOfPackages)

const packageCountOf = ({ entry }) => countOf(entry.numberOfPackages)

/**
 * The total of a notification's package counts across the lines given,
 * counting only the lines whose count is answered and reading a count that
 * is not a number as no contribution.
 *
 * @param {object[]} lines - commodity lines, as {@link linesOf} returns.
 * @returns {number|undefined} the total, or nothing when no line carries an
 * answered count.
 */
export const totalPackageCount = (lines) => {
  const countedLines = lines.filter(hasPackageCount)
  return countedLines.length === 0
    ? undefined
    : countedLines.reduce((total, line) => total + packageCountOf(line), 0)
}

export const everyIdentifyingLineHasAnimalCount = (answers, evaluation) =>
  linesOf(answers, evaluation)
    .filter(({ entry }) =>
      identifiedCommodityCodes().includes(entry.commodityCode)
    )
    .every(hasAnimalCount)

export const commodityCodesOf = (lines) => [
  ...new Set(lines.map(({ entry }) => entry.commodityCode))
]

export const linesOfCode = (lines, code) =>
  lines.filter(({ entry }) => entry.commodityCode === code)

export const entriesNotOfCode = (entries, code) =>
  entries.filter((entry) => entry.commodityCode !== code)
