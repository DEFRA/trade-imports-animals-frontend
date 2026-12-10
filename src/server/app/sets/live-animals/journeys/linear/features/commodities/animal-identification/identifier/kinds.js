import {
  CLASSIFICATION,
  COLLECTION_DATE,
  HATCHING_DATE,
  PRODUCTION_DATE
} from '../../../../../../services/commodities/rules.js'

export const TYPED_TEXT = 'typedText'
export const CHOSEN_FROM_A_LIST = 'chosenFromAList'
export const PICKED_FROM_A_CALENDAR = 'pickedFromACalendar'

const KINDS = {
  [CLASSIFICATION]: CHOSEN_FROM_A_LIST,
  [COLLECTION_DATE]: PICKED_FROM_A_CALENDAR,
  [PRODUCTION_DATE]: PICKED_FROM_A_CALENDAR,
  [HATCHING_DATE]: PICKED_FROM_A_CALENDAR
}

export const kindOf = (id) => KINDS[id] ?? TYPED_TEXT
