import { lineKey } from '../../search/selection/line-key.js'
import { lineFieldOf, lineQuestions } from '../fields.js'

export const questionsAskedOf = (entry) =>
  lineQuestions.filter((question) => question.appliesTo(entry))

const formValue = (value) =>
  typeof value === 'number' ? value.toString() : (value ?? '')

const postedText = (value) => (value ?? '').toString().trim()

export const storedValues = (lines) =>
  Object.fromEntries(
    lines.flatMap(({ index, entry }) =>
      lineQuestions.map((question) => [
        lineFieldOf(question, index),
        formValue(entry[question.name])
      ])
    )
  )

export const payloadValues = (payload, lines) =>
  Object.fromEntries(
    lines.flatMap(({ index }) =>
      lineQuestions.map((question) => {
        const field = lineFieldOf(question, index)
        return [field, postedText(payload[field])]
      })
    )
  )

const postedIndexByKey = (postedLines) =>
  new Map(postedLines.map(({ index, entry }) => [lineKey(entry), index]))

export const survivorForm = ({ postedLines, payload, survivors }) => {
  const postedIndexOfKey = postedIndexByKey(postedLines)
  const missingAnswerKeys = []
  const missingAnswerQuestions = new Set()
  const posted = []
  for (const { index, entry } of survivors) {
    const postedIndex = postedIndexOfKey.get(lineKey(entry))
    let missesARenderedAnswer = false
    for (const question of questionsAskedOf(entry)) {
      const postedField = lineFieldOf(question, postedIndex)
      if (Object.hasOwn(payload, postedField)) {
        posted.push([
          lineFieldOf(question, index),
          postedText(payload[postedField])
        ])
      } else {
        missesARenderedAnswer = true
        missingAnswerQuestions.add(question.name)
      }
    }
    if (missesARenderedAnswer) {
      missingAnswerKeys.push(lineKey(entry))
    }
  }
  return {
    values: { ...storedValues(survivors), ...Object.fromEntries(posted) },
    missingAnswerKeys,
    missingAnswerQuestions: [...missingAnswerQuestions]
  }
}
