import { speciesLabel } from '../../species-label.js'
import { buildCommodityGroups } from '../../view-model/commodity-groups.js'
import { lineFieldOf } from '../fields.js'
import { questionsAskedOf } from './values.js'

const groupLine = ({ index, entry }, values, errors) => ({
  index,
  label: speciesLabel(entry),
  questions: questionsAskedOf(entry).map((question) => {
    const field = lineFieldOf(question, index)
    return {
      field,
      ...question.view,
      value: values[field] ?? '',
      error: errors[field]
    }
  })
})

export const buildGroups = (lines, values, errors) =>
  buildCommodityGroups(lines).map((group) => ({
    ...group,
    lines: group.lines.map((line) => groupLine(line, values, errors))
  }))
