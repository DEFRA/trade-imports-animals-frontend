import {
  feature,
  scalar
} from '../../../../../../bridge/fulfilment-bindings.js'
import { animalsCertifiedFor } from '../../../../obligations/index.js'

export const evaluationBindings = feature('start', [
  scalar({ field: 'animalsCertifiedFor', obligation: animalsCertifiedFor })
])
