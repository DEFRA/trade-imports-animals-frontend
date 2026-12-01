import { packageCountCommodityCodes } from '../../../services/commodities/index.js'
import { allowListed } from '../../../../../model/obligations/helpers/index.js'
import {
  commodityCode,
  commodityLine,
  speciesCommonName,
  speciesLatinName
} from '../../../../../shared/obligations/commodity-line.js'

const numberOfPackagesReason = {
  code: 'obligation.numberOfPackages.applicable.becausePackageCountCommodity',
  explanation:
    'numberOfPackages applies on lines whose commodityCode is in the package-count list'
}

export { commodityCode, commodityLine, speciesCommonName, speciesLatinName }

export const numberOfAnimals = {
  id: '24192a3b-4c5d-4a71-8ef0-4ab1c2d3e4f6',
  name: 'numberOfAnimalsQuantity',
  within: commodityLine,
  status: 'mandatory'
}

export const numberOfPackages = {
  id: '252a3b4c-5d6e-4b82-8f01-5bc2d3e4f507',
  name: 'numberOfPackages',
  within: commodityLine,
  status: 'optional',
  applyTo: allowListed(commodityCode, packageCountCommodityCodes, null, [
    numberOfPackagesReason
  ])
}
