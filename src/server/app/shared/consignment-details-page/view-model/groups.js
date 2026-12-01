import { speciesLabel } from '../../commodity-search-page/species-label.js'
import { buildCommodityGroups } from './commodity-groups.js'
import { lineFieldOf, questionsAskedOf } from './values.js'

const groupLine = ({ lineQuestions }, { index, entry }, values, errors) => ({
  index,
  label: speciesLabel(entry),
  questions: questionsAskedOf(lineQuestions, entry).map((question) => {
    const field = lineFieldOf(question, index)
    return {
      field,
      ...question.view,
      value: values[field] ?? '',
      error: errors[field]
    }
  })
})

export const buildGroups = (binding, lines, values, errors) =>
  buildCommodityGroups(lines).map((group) => ({
    ...group,
    lines: group.lines.map((line) => groupLine(binding, line, values, errors))
  }))
