import {
  feature,
  grouped,
  scalar
} from '../../../../../../bridge/fulfilment-bindings.js'
import {
  commodityCode,
  commodityLine,
  numberOfPackages,
  quantity,
  speciesCommonName,
  speciesLatinName,
  temperature,
  totalGrossWeight
} from '../../../../obligations/index.js'

const line = {
  field: 'commodityLines',
  token: 'line',
  obligation: commodityLine
}

const lineLeaf = (field, obligation) =>
  grouped({ field, obligation, groups: [line] })

export const evaluationBindings = feature('commodities', [
  lineLeaf('commodityCode', commodityCode),
  lineLeaf('speciesLatinName', speciesLatinName),
  lineLeaf('speciesCommonName', speciesCommonName),
  lineLeaf('quantity', quantity),
  lineLeaf('numberOfPackages', numberOfPackages),
  lineLeaf('totalGrossWeight', totalGrossWeight),
  scalar({ field: 'temperature', obligation: temperature })
])
