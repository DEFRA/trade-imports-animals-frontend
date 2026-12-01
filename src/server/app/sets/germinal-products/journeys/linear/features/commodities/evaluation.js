import {
  feature,
  grouped
} from '../../../../../../bridge/fulfilment-bindings.js'
import {
  commodityCode,
  commodityLine,
  speciesCommonName,
  speciesLatinName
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
  lineLeaf('speciesCommonName', speciesCommonName)
])
