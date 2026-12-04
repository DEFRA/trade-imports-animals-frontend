import { journeyEventFields } from '../../../../../../../../common/helpers/logging/log-fields.js'
import { messageNaming } from '../../../../../../../../common/helpers/logging/message-naming.js'
import { TEMPLATES } from '../../../config.js'
import {
  HTTP_STATUS_BAD_REQUEST,
  HTTP_STATUS_INTERNAL_SERVER_ERROR
} from '../../../../../../../lib/http-status.js'
import * as state from '../../../../../../../engine/index.js'
import {
  compose,
  pageValidation,
  validate
} from '../../../../../../../lib/validate/index.js'
import * as kit from '../../../../../../../shared/kit.js'
import { copyFor } from '../../../../../../../shared/copy.js'
import { consignmentDetailsPage as page } from '../page.js'
import {
  commodityQuestionHref,
  commodityQuestionPath
} from '../commodity-question-detour.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'
import { linesOf } from '../lines.js'
import { buildRemovableCommoditiesTable } from '../view-model/selected-commodity-rows.js'
import { lineFieldOf, lineQuestions } from './fields.js'
import {
  isRemoveAction,
  isRemoveSpeciesAction,
  removeCodeOf,
  removeKeyOf
} from './remove/actions.js'
import { postRemove, postRemoveSpecies } from './remove/post-remove.js'
import { countDropIssues } from './validation/count-drop.js'
import { buildGroups } from './view-model/groups.js'
import { buildSelectedRows } from './view-model/selected-rows.js'
import {
  payloadValues,
  questionsAskedOf,
  storedValues,
  survivorForm
} from './view-model/values.js'

const view = `${TEMPLATES}/features/commodities/consignment-details/consignment-details`

const localisedCopy = copyFor({ en, cy })
const copy = localisedCopy.consignmentDetails
const selectedCommoditiesCopy = localisedCopy.selectedCommodities

const fieldChecksFor = (lines, reading) =>
  compose(
    ...lineQuestions.flatMap((question) =>
      lines
        .filter(({ entry }) => question.appliesTo(entry))
        .map(({ index }) =>
          question.check(lineFieldOf(question, index), reading)
        )
    )
  )

const storedLinesOf = (answers) =>
  (answers.commodityLines ?? []).map((entry, index) => ({ entry, index }))

export const meta = {
  ...page,
  collects: [],
  validation: pageValidation({
    fields: ({ lines }, { stored }) => fieldChecksFor(lines, { stored }),
    fromPayload: (payload) => payload,
    fromAnswers: (answers) => {
      const lines = storedLinesOf(answers)
      return { lines, ...storedValues(lines) }
    }
  })
}

const patchOf = (lines, cleaned) => ({
  commodityLines: lines.map(({ index, entry }) => ({
    ...entry,
    ...Object.fromEntries(
      questionsAskedOf(entry).map((question) => [
        question.name,
        cleaned[lineFieldOf(question, index)] ?? ''
      ])
    )
  }))
})

const issuesAsErrors = (issues) =>
  Object.fromEntries(issues.map((issue) => [issue.field, issue.text]))

const issuesAsErrorSummary = (issues) => ({
  titleText: kit.sharedCopy.errorSummary.title,
  errorList: issues.map(({ text, href }) => ({ text, href }))
})

const selectedCommoditiesContext = (lines) => {
  const selectedRows = buildSelectedRows(lines)
  return {
    selectedRows,
    selectedTable: buildRemovableCommoditiesTable(
      selectedRows,
      selectedCommoditiesCopy,
      copy.table
    )
  }
}

const render = ({
  request,
  h,
  current,
  lines,
  values,
  errors = {},
  errorSummary = null,
  recoverableError = false
}) =>
  h.view(view, {
    ...kit.base(copy.title, {
      backLink: kit.trailBackLink(request),
      journey: current.journey,
      page,
      recoverableError
    }),
    copy,
    selectedCommoditiesCopy,
    addHref: commodityQuestionHref(request, page),
    groups: buildGroups(lines, values, errors),
    ...selectedCommoditiesContext(lines),
    errors,
    errorSummary: errorSummary ?? kit.errorSummary(errors)
  })

const renderRefusal = (renderOptions) =>
  render(renderOptions).code(HTTP_STATUS_BAD_REQUEST)

const get = async (request, h) => {
  const current = await state.get(request, h)
  const { answers, evaluation } = current
  const lines = linesOf(answers, evaluation)
  if (lines.length === 0) {
    request.logger.info(
      journeyEventFields({
        journeyId: request.params.journeyId,
        reason: 'no-commodities-on-load'
      }),
      'Redirected to the commodity question'
    )
    return h.redirect(commodityQuestionPath(request))
  }
  return render({
    request,
    h,
    current,
    lines,
    values: storedValues(lines)
  })
}

const renderAfterRemoval = async (
  request,
  h,
  { postedLines, payload, action }
) => {
  const current = await state.get(request, h)
  const { answers, evaluation } = current
  const survivors = linesOf(answers, evaluation)
  const { values, missingAnswerKeys, missingAnswerQuestions } = survivorForm({
    postedLines,
    payload,
    survivors
  })
  if (missingAnswerKeys.length > 0) {
    request.logger.warn(
      journeyEventFields({ journeyId: request.params.journeyId }),
      messageNaming(
        'A removal post named no answer the page renders for a surviving line: its stored value is shown',
        {
          action,
          lineKeys: missingAnswerKeys,
          questions: missingAnswerQuestions
        }
      )
    )
  }
  return render({ request, h, current, lines: survivors, values })
}

const saveAnswers = async (request, h, { current, lines, values, cleaned }) => {
  const { value: committed, failure } = await kit.recoverableSave(
    request,
    () => state.commit(request, h, patchOf(lines, cleaned)),
    () =>
      render({
        request,
        h,
        current,
        lines,
        values,
        recoverableError: true
      }).code(HTTP_STATUS_INTERNAL_SERVER_ERROR)
  )
  return failure ?? h.redirect(kit.nextTarget(request, page, committed.scope))
}

const postRemoval = (action, { request, h, lines, payload }) => {
  const removal = {
    request,
    h,
    renderSurvivors: () =>
      renderAfterRemoval(request, h, { postedLines: lines, payload, action })
  }
  return isRemoveSpeciesAction(action)
    ? postRemoveSpecies({ ...removal, key: removeKeyOf(action) })
    : postRemove({ ...removal, commodityCode: removeCodeOf(action) })
}

const post = async (request, h) => {
  const current = await state.get(request, h)
  const { answers, evaluation } = current
  const lines = linesOf(answers, evaluation)
  const payload = request.payload ?? {}
  const action = (payload.action ?? '').toString()
  if (isRemoveSpeciesAction(action) || isRemoveAction(action)) {
    return postRemoval(action, { request, h, lines, payload })
  }

  const values = payloadValues(payload, lines)
  const { value: cleaned, errors } = validate(
    fieldChecksFor(lines, { stored: false }),
    payload
  )
  if (errors) {
    return renderRefusal({ request, h, current, lines, values, errors })
  }

  const issues = countDropIssues(request, lines, values)
  if (issues.length > 0) {
    return renderRefusal({
      request,
      h,
      current,
      lines,
      values,
      errors: issuesAsErrors(issues),
      errorSummary: issuesAsErrorSummary(issues)
    })
  }

  return saveAnswers(request, h, { current, lines, values, cleaned })
}

export const routes = kit.pageRoutes(page, { get, post })
