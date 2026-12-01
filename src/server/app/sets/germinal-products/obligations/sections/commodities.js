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

export const donorNameOrId = {
  id: '1b3b1c59-9257-404b-9262-91c06bf22350',
  name: 'donorNameOrId',
  within: commodityLine,
  status: 'optional'
}

export const collectionDate = {
  id: '013e854e-770c-4223-bd44-e0fe0817b6b1',
  name: 'collectionDate',
  within: commodityLine,
  status: 'optional'
}

export const productionDate = {
  id: '24919302-8448-4408-bf29-715a1c897c30',
  name: 'productionDate',
  within: commodityLine,
  status: 'optional'
}

export const identificationMark = {
  id: '48c6ee5b-f846-4301-a641-aa1d30c88e77',
  name: 'identificationMark',
  within: commodityLine,
  status: 'optional'
}
