import { packageCountCommodityCodes } from '../../services/commodities/index.js'
import { allowListed } from '../../../../model/obligations/helpers/index.js'

const numberOfPackagesReason = {
  code: 'obligation.numberOfPackages.applicable.becausePackageCountCommodity',
  explanation:
    'numberOfPackages applies on lines whose commodityCode is in the package-count list'
}

export const commodityLine = {
  id: '20e5f607-1829-4c3d-8abc-06d7e8f9a0b2',
  name: 'commodityLines',
  requires: {
    minEntries: 1,
    errorCode: 'obligation.commodityLine.atLeastOne'
  }
}

export const commodityCode = {
  id: '21f60718-192a-4d4e-8bcd-17e8f9a0b1c3',
  name: 'commodityCode',
  within: commodityLine,
  status: 'mandatory'
}

export const speciesLatinName = {
  id: '2318293a-3b4c-4f60-8def-39a0b1c2d3e5',
  name: 'speciesLatinName',
  within: commodityLine,
  status: 'mandatory'
}

export const speciesCommonName = {
  id: 'c8824345-0a1a-421d-8f35-f932fa1874f7',
  name: 'speciesCommonName',
  within: commodityLine,
  status: 'optional'
}

export const quantity = {
  id: 'b1c2d3e4-f5a6-4b78-9c01-d2e3f4a5b6c7',
  name: 'quantity',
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
