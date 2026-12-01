import { lineKey } from '../selection/line-key.js'
import { removeActionFor } from '../selection/remove-action.js'
import { commodityLabel } from '../commodity-label.js'

const itemFor = (row, label, copy) => ({
  label: row.speciesLatinName,
  removeLabel: copy.selected.remove(row.speciesLatinName, label),
  removeAction: removeActionFor(lineKey(row))
})

const groupFor =
  (copy) =>
  ([commodityCode, rowsForCode]) => {
    const label = commodityLabel(commodityCode)
    return {
      label,
      items: rowsForCode.map((row) => itemFor(row, label, copy))
    }
  }

const groupsFor = (rows, copy) =>
  [...Map.groupBy(rows, (row) => row.commodityCode)].map(groupFor(copy))

export const selectedSummary = (rows, copy) => ({
  count: rows.length,
  heading: copy.selected.heading(rows.length),
  groups: groupsFor(rows, copy)
})
