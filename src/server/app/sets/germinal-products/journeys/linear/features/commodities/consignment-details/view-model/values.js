import { lineKey } from '../../search/selection/line-key.js'
import { TEMPERATURE_FIELD, lineFieldOf, lineQuestions } from '../fields.js'

export const questionsAskedOf = (entry) =>
  lineQuestions.filter((question) => question.appliesTo(entry))

const formValue = (value) =>
  typeof value === 'number' ? value.toString() : (value ?? '')

export const postedText = (value) => (value ?? '').toString().trim()

export const storedValues = (lines, answers) => ({
  ...Object.fromEntries(
    lines.flatMap(({ index, entry }) =>
      lineQuestions.map((question) => [
        lineFieldOf(question, index),
        formValue(entry[question.name])
      ])
    )
  ),
  [TEMPERATURE_FIELD]: formValue(answers[TEMPERATURE_FIELD])
})

export const payloadValues = (payload, lines) => ({
  ...Object.fromEntries(
    lines.flatMap(({ index }) =>
      lineQuestions.map((question) => {
        const field = lineFieldOf(question, index)
        return [field, postedText(payload[field])]
      })
    )
  ),
  [TEMPERATURE_FIELD]: postedText(payload[TEMPERATURE_FIELD])
})

const postedIndexByKey = (postedLines) =>
  new Map(postedLines.map(({ index, entry }) => [lineKey(entry), index]))

const postedTemperature = (payload) =>
  Object.hasOwn(payload, TEMPERATURE_FIELD)
    ? { [TEMPERATURE_FIELD]: postedText(payload[TEMPERATURE_FIELD]) }
    : {}

export const survivorForm = ({ postedLines, payload, survivors, answers }) => {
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
    values: {
      ...storedValues(survivors, answers),
      ...Object.fromEntries(posted),
      ...postedTemperature(payload)
    },
    missingAnswerKeys,
    missingAnswerQuestions: [...missingAnswerQuestions]
  }
}
