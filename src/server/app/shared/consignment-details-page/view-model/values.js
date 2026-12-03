import { lineKey } from '../../commodity-search-page/selection/line-key.js'

export const lineFieldOf = (question, index) => `${question.name}-${index}`

export const questionsAskedOf = (lineQuestions, entry) =>
  lineQuestions.filter((question) => question.appliesTo(entry))

const formValue = (value) =>
  typeof value === 'number' ? value.toString() : (value ?? '')

export const postedText = (value) => (value ?? '').toString().trim()

export const storedValues = (
  { lineQuestions, pageQuestions },
  lines,
  answers
) => ({
  ...Object.fromEntries(
    lines.flatMap(({ index, entry }) =>
      lineQuestions.map((question) => [
        lineFieldOf(question, index),
        formValue(entry[question.name])
      ])
    )
  ),
  ...Object.fromEntries(
    pageQuestions.map(({ name }) => [name, formValue(answers[name])])
  )
})

export const payloadValues = (
  { lineQuestions, pageQuestions },
  payload,
  lines
) => ({
  ...Object.fromEntries(
    lines.flatMap(({ index }) =>
      lineQuestions.map((question) => {
        const field = lineFieldOf(question, index)
        return [field, postedText(payload[field])]
      })
    )
  ),
  ...Object.fromEntries(
    pageQuestions.map(({ name }) => [name, postedText(payload[name])])
  )
})

const postedIndexByKey = (postedLines) =>
  new Map(postedLines.map(({ index, entry }) => [lineKey(entry), index]))

export const survivorForm = (
  binding,
  { postedLines, payload, survivors, answers }
) => {
  const postedIndexOfKey = postedIndexByKey(postedLines)
  const missingAnswerKeys = []
  const missingAnswerQuestions = new Set()
  const posted = []
  for (const { index, entry } of survivors) {
    const postedIndex = postedIndexOfKey.get(lineKey(entry))
    let missesARenderedAnswer = false
    for (const question of questionsAskedOf(binding.lineQuestions, entry)) {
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
  const postedPageAnswers = binding.pageQuestions
    .filter(({ name }) => Object.hasOwn(payload, name))
    .map(({ name }) => [name, postedText(payload[name])])
  return {
    values: {
      ...storedValues(binding, survivors, answers),
      ...Object.fromEntries([...posted, ...postedPageAnswers])
    },
    missingAnswerKeys,
    missingAnswerQuestions: [...missingAnswerQuestions]
  }
}
