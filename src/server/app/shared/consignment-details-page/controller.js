import {
  HTTP_STATUS_BAD_REQUEST,
  HTTP_STATUS_INTERNAL_SERVER_ERROR
} from '../../lib/http-status.js'
import * as state from '../../engine/index.js'
import { compose, pageValidation, validate } from '../../lib/validate/index.js'
import * as kit from '../kit.js'
import {
  isRemoveAction,
  isRemoveSpeciesAction,
  removeCodeOf,
  removeKeyOf
} from './remove/actions.js'
import { postRemove, postRemoveSpecies } from './remove/post-remove.js'
import { linesOf } from './lines.js'
import { buildGroups } from './view-model/groups.js'
import { buildRemovableCommoditiesTable } from './view-model/selected-commodity-rows.js'
import { buildRowsWithRemoveAction } from './view-model/selected-rows.js'
import {
  lineFieldOf,
  payloadValues,
  questionsAskedOf,
  storedValues,
  survivorForm
} from './view-model/values.js'

const view = 'shared/consignment-details-page/template'

const noFurtherIssues = () => []

const lineChecksFor = ({ lineQuestions }, lines, reading) =>
  lineQuestions.flatMap((question) =>
    lines
      .filter(({ entry }) => question.appliesTo(entry))
      .map(({ index }) => question.check(lineFieldOf(question, index), reading))
  )

const pageChecksFor = ({ pageQuestions }, reading) =>
  pageQuestions
    .filter((question) => question.check)
    .map((question) => question.check(question.name, reading))

const fieldChecksFor = (form, lines, reading) =>
  compose(
    ...lineChecksFor(form, lines, reading),
    ...pageChecksFor(form, reading)
  )

const storedLinesOf = (answers) =>
  (answers.commodityLines ?? []).map((entry, index) => ({ entry, index }))

const storedValidationOf = (form) =>
  pageValidation({
    fields: ({ lines }, { stored }) => fieldChecksFor(form, lines, { stored }),
    fromPayload: (payload) => payload,
    fromAnswers: (answers) => {
      const lines = storedLinesOf(answers)
      return { lines, ...storedValues(form, lines, answers) }
    }
  })

const pageQuestionViews = ({ pageQuestions }, values, errors) =>
  pageQuestions.map(({ name, view: questionView }) => ({
    name,
    ...questionView,
    error: errors[name],
    items: questionView.options.map((option) => ({
      ...option,
      checked: option.value === values[name]
    }))
  }))

const patchOf = ({ lineQuestions, pageQuestions }, lines, cleaned) => ({
  commodityLines: lines.map(({ index, entry }) => ({
    ...entry,
    ...Object.fromEntries(
      questionsAskedOf(lineQuestions, entry).map((question) => [
        question.name,
        cleaned[lineFieldOf(question, index)] ?? ''
      ])
    )
  })),
  ...Object.fromEntries(
    pageQuestions.map(({ name }) => [name, cleaned[name] ?? ''])
  )
})

const issuesAsErrors = (issues) =>
  Object.fromEntries(issues.map((issue) => [issue.field, issue.text]))

const issuesAsErrorSummary = (issues) => ({
  titleText: kit.sharedCopy.errorSummary.title,
  errorList: issues.map(({ text, href }) => ({ text, href }))
})

const selectedCommoditiesContext = (binding, lines) => {
  const selectedRows = buildRowsWithRemoveAction(
    lines,
    binding.listsSpeciesIndividually
  )
  return {
    selectedRows,
    selectedTable: buildRemovableCommoditiesTable(
      selectedRows,
      binding.selectedCommoditiesCopy,
      binding.copy.table
    )
  }
}

const renderPage = (
  binding,
  {
    request,
    h,
    current,
    lines,
    values,
    errors = {},
    errorSummary = null,
    recoverableError = false
  }
) =>
  h.view(view, {
    ...kit.base(binding.copy.title, {
      backLink: kit.trailBackLink(request),
      journey: current.journey,
      page: binding.page,
      recoverableError
    }),
    copy: binding.copy,
    selectedCommoditiesCopy: binding.selectedCommoditiesCopy,
    addHref: binding.detour.commodityQuestionHref(request, binding.page),
    groups: buildGroups(binding.form, lines, values, errors),
    pageQuestions: pageQuestionViews(binding.form, values, errors),
    ...selectedCommoditiesContext(binding, lines),
    errors,
    errorSummary: errorSummary ?? kit.errorSummary(errors)
  })

const renderRefusal = (binding, renderOptions) =>
  renderPage(binding, renderOptions).code(HTTP_STATUS_BAD_REQUEST)

const getPage = async (binding, request, h) => {
  const current = await state.get(request, h)
  const { answers, evaluation } = current
  const lines = linesOf(answers, evaluation)
  if (lines.length === 0) {
    request.logger.info(
      {
        journeyId: request.params.journeyId,
        reason: 'no-commodities-on-load'
      },
      'Redirected to the commodity question'
    )
    return h.redirect(binding.detour.commodityQuestionPath(request))
  }
  return renderPage(binding, {
    request,
    h,
    current,
    lines,
    values: storedValues(binding.form, lines, answers)
  })
}

const renderAfterRemoval = async (
  binding,
  request,
  h,
  { postedLines, payload, action }
) => {
  const current = await state.get(request, h)
  const { answers, evaluation } = current
  const survivors = linesOf(answers, evaluation)
  const { values, missingAnswerKeys, missingAnswerQuestions } = survivorForm(
    binding.form,
    { postedLines, payload, survivors, answers }
  )
  if (missingAnswerKeys.length > 0) {
    request.logger.warn(
      {
        journeyId: request.params.journeyId,
        action,
        lineKeys: missingAnswerKeys,
        questions: missingAnswerQuestions
      },
      'A removal post named no answer the page renders for a surviving line: its stored value is shown'
    )
  }
  return renderPage(binding, {
    request,
    h,
    current,
    lines: survivors,
    values
  })
}

const saveAnswers = async (
  binding,
  request,
  h,
  { current, lines, values, cleaned }
) => {
  const { value: committed, failure } = await kit.recoverableSave(
    request,
    () => state.commit(request, h, patchOf(binding.form, lines, cleaned)),
    () =>
      renderPage(binding, {
        request,
        h,
        current,
        lines,
        values,
        recoverableError: true
      }).code(HTTP_STATUS_INTERNAL_SERVER_ERROR)
  )
  return (
    failure ??
    h.redirect(kit.nextTarget(request, binding.page, committed.scope))
  )
}

const postRemoval = (binding, action, { request, h, lines, payload }) => {
  const removal = {
    request,
    h,
    renderSurvivors: () =>
      renderAfterRemoval(binding, request, h, {
        postedLines: lines,
        payload,
        action
      })
  }
  const removalBinding = {
    listsSpeciesIndividually: binding.listsSpeciesIndividually,
    commodityQuestionPath: binding.detour.commodityQuestionPath
  }
  return isRemoveSpeciesAction(action)
    ? postRemoveSpecies(removalBinding, {
        ...removal,
        key: removeKeyOf(action)
      })
    : postRemove(removalBinding, {
        ...removal,
        commodityCode: removeCodeOf(action)
      })
}

const postPage = async (binding, request, h) => {
  const current = await state.get(request, h)
  const { answers, evaluation } = current
  const lines = linesOf(answers, evaluation)
  const payload = request.payload ?? {}
  const action = (payload.action ?? '').toString()
  if (isRemoveSpeciesAction(action) || isRemoveAction(action)) {
    return postRemoval(binding, action, { request, h, lines, payload })
  }

  const values = payloadValues(binding.form, payload, lines)
  const { value: cleaned, errors } = validate(
    fieldChecksFor(binding.form, lines, { stored: false }),
    payload
  )
  if (errors) {
    return renderRefusal(binding, {
      request,
      h,
      current,
      lines,
      values,
      errors
    })
  }

  const issues = binding.furtherCheck({ request, lines, values })
  if (issues.length > 0) {
    return renderRefusal(binding, {
      request,
      h,
      current,
      lines,
      values,
      errors: issuesAsErrors(issues),
      errorSummary: issuesAsErrorSummary(issues)
    })
  }

  return saveAnswers(binding, request, h, { current, lines, values, cleaned })
}

export const consignmentDetailsPageController = ({
  page,
  copy,
  selectedCommoditiesCopy,
  lineQuestions,
  pageQuestions = [],
  furtherCheck = noFurtherIssues,
  listsSpeciesIndividually,
  detour
}) => {
  const binding = {
    page,
    copy,
    selectedCommoditiesCopy,
    form: { lineQuestions, pageQuestions },
    furtherCheck,
    listsSpeciesIndividually,
    detour
  }
  const meta = {
    ...page,
    collects: pageQuestions.map(({ name }) => name),
    validation: storedValidationOf(binding.form)
  }
  return {
    meta,
    routes: kit.pageRoutes(page, {
      get: (request, h) => getPage(binding, request, h),
      post: (request, h) => postPage(binding, request, h)
    })
  }
}
