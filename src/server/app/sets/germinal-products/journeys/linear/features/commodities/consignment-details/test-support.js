import { speciesLabel } from '../species-label.js'
import { BOS_TAURUS_ROW, GERMINAL_CATTLE_CODE } from '../test-support.js'
import { lineFieldOf } from './fields.js'

export const questionRenderedFor = (line, question) =>
  line.questions.find(
    ({ field }) => field === lineFieldOf(question, line.index)
  )

export const valueRenderedFor = (line, question) =>
  questionRenderedFor(line, question).value

export const fieldsRenderedFor = (line) =>
  line.questions.map(({ field }) => field)

export const selectedTableHeadings = {
  commodityCode: 'Commodity code',
  species: 'Species',
  actionsHidden: 'Actions'
}

export const SPECIES_LABEL = speciesLabel(BOS_TAURUS_ROW)
export const HTML_LABEL = 'Felis <catus> & friends'
export const ESCAPED_LABEL = 'Felis &lt;catus&gt; &amp; friends'
export const RIGHT = 'govuk-!-text-align-right'

const WRAPPING = 'app-table__cell--break-anywhere'

export const leadingCells = [
  { text: GERMINAL_CATTLE_CODE, classes: WRAPPING },
  { html: SPECIES_LABEL, classes: WRAPPING }
]
