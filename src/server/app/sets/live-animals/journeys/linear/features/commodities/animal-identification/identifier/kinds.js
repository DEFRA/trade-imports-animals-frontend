import { CLASSIFICATION } from '../../../../../../services/commodities/rules.js'

export const TYPED_TEXT = 'typedText'
export const CHOSEN_FROM_A_LIST = 'chosenFromAList'

export const kindOf = (id) =>
  id === CLASSIFICATION ? CHOSEN_FROM_A_LIST : TYPED_TEXT
