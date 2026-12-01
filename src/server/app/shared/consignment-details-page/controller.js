import {
  HTTP_STATUS_BAD_REQUEST,
  HTTP_STATUS_INTERNAL_SERVER_ERROR
} from '../../lib/http-status.js'
import * as state from '../../engine/index.js'
import { compose, validate } from '../../lib/validate/index.js'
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

const lineChecksFor = ({ lineQuestions }, lines) =>
  lineQuestions.flatMap((question) =>
    lines
      .filter(({ entry }) => question.appliesTo(entry))
      .map(({ index }) => question.check(lineFieldOf(question, index)))
  )

const pageChecksFor = ({ pageQuestions }) =>
  pageQuestions
    .filter((question) => question.check)
    .map((question) => question.check(question.name))

const fieldChecksFor = (form, lines) =>
  compose(...lineChecksFor(form, lines), ...pageChecksFor(form))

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
        cleaned[lineFieldOf(question, index)]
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
  const form = { lineQuestions, pageQuestions }
  const removalBinding = {
    listsSpeciesIndividually,
    commodityQuestionPath: detour.commodityQuestionPath
  }
  const meta = {
    ...page,
    collects: pageQuestions.map(({ name }) => name)
  }

  const selectedCommoditiesContext = (lines) => {
    const selectedRows = buildRowsWithRemoveAction(
      lines,
      listsSpeciesIndividually
    )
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
      addHref: detour.commodityQuestionHref(request, page),
      groups: buildGroups(form, lines, values, errors),
      pageQuestions: pageQuestionViews(form, values, errors),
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
        {
          journeyId: request.params.journeyId,
          reason: 'no-commodities-on-load'
        },
        'Redirected to the commodity question'
      )
      return h.redirect(detour.commodityQuestionPath(request))
    }
    return render({
      request,
      h,
      current,
      lines,
      values: storedValues(form, lines, answers)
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
    const { values, missingAnswerKeys, missingAnswerQuestions } = survivorForm(
      form,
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
    return render({ request, h, current, lines: survivors, values })
  }

  const saveAnswers = async (
    request,
    h,
    { current, lines, values, cleaned }
  ) => {
    const { value: committed, failure } = await kit.recoverableSave(
      request,
      () => state.commit(request, h, patchOf(form, lines, cleaned)),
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

  const post = async (request, h) => {
    const current = await state.get(request, h)
    const { answers, evaluation } = current
    const lines = linesOf(answers, evaluation)
    const payload = request.payload ?? {}
    const action = (payload.action ?? '').toString()
    const removal = {
      request,
      h,
      renderSurvivors: () =>
        renderAfterRemoval(request, h, { postedLines: lines, payload, action })
    }
    if (isRemoveSpeciesAction(action)) {
      return postRemoveSpecies(removalBinding, {
        ...removal,
        key: removeKeyOf(action)
      })
    }
    if (isRemoveAction(action)) {
      return postRemove(removalBinding, {
        ...removal,
        commodityCode: removeCodeOf(action)
      })
    }

    const values = payloadValues(form, payload, lines)
    const { value: cleaned, errors } = validate(
      fieldChecksFor(form, lines),
      payload
    )
    if (errors) {
      return renderRefusal({ request, h, current, lines, values, errors })
    }

    const issues = furtherCheck({ request, lines, values })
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

  return { meta, routes: kit.pageRoutes(page, { get, post }) }
}
