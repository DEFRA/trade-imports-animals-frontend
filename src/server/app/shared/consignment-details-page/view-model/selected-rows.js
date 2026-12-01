import { lineKey } from '../../commodity-search-page/selection/line-key.js'
import { removeActionFor, removeSpeciesActionFor } from '../remove/actions.js'
import { buildSelectedCommodityRows } from './selected-commodity-rows.js'

const removeActionOf = ({ perSpecies, code, lines }) =>
  perSpecies
    ? removeSpeciesActionFor(lineKey(lines[0].entry))
    : removeActionFor(code)

export const buildRowsWithRemoveAction = (lines, listsSpeciesIndividually) =>
  buildSelectedCommodityRows(lines, listsSpeciesIndividually).map((row) => ({
    code: row.code,
    labels: row.labels,
    removeAction: removeActionOf(row)
  }))
