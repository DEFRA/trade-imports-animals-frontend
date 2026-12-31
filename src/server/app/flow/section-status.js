import {
  FULFILLED,
  IN_PROGRESS,
  NA,
  OPTIONAL,
  statusOf
} from '../bridge/status/index.js'
import { collectsOf } from './dispatch.js'
import { journeyRowStatus, journeyTaskRows } from './journey-flow.js'

export const sectionObligationIds = (section) =>
  section.pages.flatMap((page) => collectsOf(page.id))

export const sectionStatus = (section, answers, inScope, evaluation) =>
  statusOf(sectionObligationIds(section), answers, inScope, evaluation)

export const rowParts = (row) =>
  row.parts ?? row.pages.flatMap((page) => collectsOf(page.id))

const rowApplies = (row, answers, evaluation) =>
  row.applies?.(answers, evaluation) ?? true

const extraAnswerGiven = (row, answers, evaluation) =>
  row.extraAnswerGiven?.(answers, evaluation) ?? true

export const rowStatus = (row, answers, inScope, evaluation) => {
  if (!rowApplies(row, answers, evaluation)) {
    return NA
  }
  const status = statusOf(rowParts(row), answers, inScope, evaluation)
  return status === FULFILLED && !extraAnswerGiven(row, answers, evaluation)
    ? IN_PROGRESS
    : status
}

/** True for a status that leaves nothing for the trader to do: fulfilled, not
 * applicable or optional. */
export const rowReady = (status) =>
  status === FULFILLED || status === NA || status === OPTIONAL

export const readyForCheckYourAnswers = (answers, inScope, evaluation) =>
  journeyTaskRows().every((row) =>
    rowReady(journeyRowStatus(row, answers, inScope, evaluation))
  )
