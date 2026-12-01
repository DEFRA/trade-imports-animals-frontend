import { packageCountCommodityCodes } from '../../../services/commodities/index.js'
import {
  commodityCode,
  commodityLine,
  numberOfPackagesFor,
  speciesCommonName,
  speciesLatinName
} from '../../../../../shared/obligations/commodity-line.js'

export { commodityCode, commodityLine, speciesCommonName, speciesLatinName }

export const numberOfAnimals = {
  id: '24192a3b-4c5d-4a71-8ef0-4ab1c2d3e4f6',
  name: 'numberOfAnimalsQuantity',
  within: commodityLine,
  status: 'mandatory'
}

export const numberOfPackages = numberOfPackagesFor(packageCountCommodityCodes)
