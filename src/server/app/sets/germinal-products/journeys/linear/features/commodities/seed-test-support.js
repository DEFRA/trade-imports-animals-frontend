import { withGerminalOriginSaved } from '../../../../test-support.js'
import { BOS_TAURUS_ROW } from './test-support.js'

export const seedTwoSpeciesOfOneCommodity = (
  lines = {},
  { quantities } = {}
) => {
  const waterBuffaloRow = {
    commodityCode: BOS_TAURUS_ROW.commodityCode,
    speciesLatinName: 'Bubalus bubalis',
    speciesCommonName: 'Water Buffalo'
  }
  const quantityAt = (index) =>
    quantities ? { quantity: quantities[index] } : {}

  return withGerminalOriginSaved({
    commodityLines: [
      { ...BOS_TAURUS_ROW, ...quantityAt(0), ...lines.first },
      { ...waterBuffaloRow, ...quantityAt(1), ...lines.second }
    ]
  })
}
