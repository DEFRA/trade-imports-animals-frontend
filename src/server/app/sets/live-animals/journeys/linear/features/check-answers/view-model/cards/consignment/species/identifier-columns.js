import { isBlank } from '../../../../../../../../../../lib/answered.js'
import { identifierColumns } from '../../../../../commodities/animal-identification/identifier/table.js'

export const filledIdentifierColumns = (
  units,
  commodityCode,
  speciesLatinName
) =>
  identifierColumns(commodityCode, speciesLatinName).filter(([id]) =>
    units.some((unit) => !isBlank(unit[id]))
  )
