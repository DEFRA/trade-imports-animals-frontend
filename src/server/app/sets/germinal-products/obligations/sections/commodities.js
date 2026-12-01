import { packageCountCommodityCodes } from '../../services/commodities/index.js'
import {
  commodityCode,
  commodityLine,
  numberOfPackagesFor,
  speciesCommonName,
  speciesLatinName
} from '../../../../shared/obligations/commodity-line.js'

export { commodityCode, commodityLine, speciesCommonName, speciesLatinName }

export const quantity = {
  id: 'b1c2d3e4-f5a6-4b78-9c01-d2e3f4a5b6c7',
  name: 'quantity',
  within: commodityLine,
  status: 'mandatory'
}

export const numberOfPackages = numberOfPackagesFor(packageCountCommodityCodes)

export const totalGrossWeight = {
  id: 'c2d3e4f5-a6b7-4c89-8d12-e3f4a5b6c7d8',
  name: 'totalGrossWeight',
  within: commodityLine,
  status: 'optional'
}

export const temperature = {
  id: 'd3e4f5a6-b7c8-4d90-9e23-f4a5b6c7d8e9',
  name: 'temperature',
  status: 'optional'
}
