import { hasErrors } from '../lib/validate/index.js'
import { validationOf } from './dispatch.js'
import { journeyTaskRows, taskRowOfId } from './journey-flow.js'

const NO_ERRORS = Object.freeze({})

/**
 * One task row's stored-answer errors merged across its pages.
 *
 * @returns {Promise<object>} the errors keyed by field, `{}` when every stored
 * answer still passes or the row has no validated pages.
 */
export const rowStoredErrors = async (row, answers, context) => {
  let merged = NO_ERRORS
  for (const page of row.pages) {
    const validation = validationOf(page.id)
    if (!validation) {
      continue
    }
    const { errors } = await validation.onStored(answers, context)
    if (hasErrors(errors)) {
      merged = merged === NO_ERRORS ? errors : { ...merged, ...errors }
    }
  }
  return merged
}

/**
 * The ids of the configured set's task rows whose stored answers no longer
 * pass their own page's rules, however the engine still counts them.
 *
 * @returns {Promise<Set<string>>} the row ids.
 */
export const invalidRowIds = async (answers, context) => {
  const invalid = new Set()
  for (const row of journeyTaskRows()) {
    if (hasErrors(await rowStoredErrors(row, answers, context))) {
      invalid.add(row.id)
    }
  }
  return invalid
}

/**
 * The review entries whose stored answers no longer pass their rows' rules.
 *
 * @param {{ id: string, rows: string[] }[]} entries - each entry with the ids
 * of the task rows whose answers it shows.
 * @returns {Promise<object>} entry id to the first message its rows produced:
 * an entry names one broken answer, not every one behind it.
 */
export const entryStoredErrors = async (entries, answers, context) => {
  const result = {}
  for (const entry of entries) {
    for (const rowId of entry.rows) {
      const row = taskRowOfId(rowId)
      const errors = row
        ? await rowStoredErrors(row, answers, context)
        : NO_ERRORS
      const [message] = Object.values(errors)
      if (message) {
        result[entry.id] = message
        break
      }
    }
  }
  return result
}
