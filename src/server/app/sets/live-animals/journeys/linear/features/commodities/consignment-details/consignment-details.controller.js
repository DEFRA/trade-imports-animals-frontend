import { journeyEventFields } from '../../../../../../../../common/helpers/logging/log-fields.js'
import { journeyLogArguments } from '../../../../../../../../common/helpers/logging/journey-log-arguments.js'
import { TEMPLATES } from '../../../config.js'
import { HTTP_STATUS_BAD_REQUEST } from '../../../../../../../lib/http-status.js'
import * as state from '../../../../../../../engine/index.js'
import { validate } from '../../../../../../../lib/validate/index.js'
import * as kit from '../../../../../../../shared/kit.js'
import { copyFor } from '../../../../../../../shared/copy.js'
import { consignmentDetailsPage as page } from '../page.js'
import {
  commodityQuestionHref,
  commodityQuestionPath
} from '../commodity-question-detour.js'
import { lineKey } from '../search/selection/line-key.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'
import { copy as sharedEn } from '../../../../../../../shared/copy.en.js'
import { copy as sharedCy } from '../../../../../../../shared/copy.cy.js'
import { packagesApply } from '../../check-answers/view-model/applicability.js'
import { animalsField, fieldsFor, packagesField } from './fields.js'
import { linesOf } from '../lines.js'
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
import { buildRemovableCommoditiesTable } from '../view-model/selected-commodity-rows.js'
import {
  payloadValues,
  storedValues,
  survivorForm
} from './view-model/values.js'

export const meta = { ...page, collects: [] }
const view = `${TEMPLATES}/features/commodities/consignment-details/consignment-details`

const localisedCopy = copyFor({ en, cy })
const copy = localisedCopy.consignmentDetails
const selectedCommoditiesCopy = localisedCopy.selectedCommodities
const sharedCopy = copyFor({ en: sharedEn, cy: sharedCy })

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
  errorSummary = null
}) =>
  h.view(view, {
    ...kit.base(copy.title, {
      backLink: kit.trailBackLink(request),
      journey: current.journey,
      page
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

const renderAfterRemoval = async (request, h, postedLines, payload, action) => {
  const current = await state.get(request, h)
  const { answers, evaluation } = current
  const lines = linesOf(answers, evaluation)
  const { values, missingCountKeys } = survivorForm(postedLines, payload, lines)
  if (missingCountKeys.length > 0) {
    request.logger.warn(
      ...journeyLogArguments(
        {
          journeyId: request.params.journeyId,
          action,
          lineKeys: missingCountKeys
        },
        'A removal post named no count the page renders for a surviving line: its stored value is shown'
      )
    )
  }
  return render({
    request,
    h,
    current,
    lines,
    values
  })
}

const post = async (request, h) => {
  const current = await state.get(request, h)
  const { answers, evaluation } = current
  const lines = linesOf(answers, evaluation)
  const payload = request.payload ?? {}
  const action = (payload.action ?? '').toString()
  const renderSurvivors = () =>
    renderAfterRemoval(request, h, lines, payload, action)
  if (isRemoveSpeciesAction(action)) {
    return postRemoveSpecies(
      request,
      h,
      removeKeyOf(action),
      lineKey,
      renderSurvivors
    )
  }
  if (isRemoveAction(action)) {
    return postRemove(
      request,
      h,
      removeCodeOf(action),
      lineKey,
      renderSurvivors
    )
  }
  const values = payloadValues(payload, lines)
  const { errors } = validate(fieldsFor(lines), payload)
  if (errors) {
    return renderRefusal({ request, h, current, lines, values, errors })
  }

  const issues = countDropIssues(request, lines, values)
  if (issues.length > 0) {
    const countDropErrors = Object.fromEntries(
      issues.map((issue) => [issue.field, issue.text])
    )
    return renderRefusal({
      request,
      h,
      current,
      lines,
      values,
      errors: countDropErrors,
      errorSummary: {
        titleText: sharedCopy.errorSummary.title,
        errorList: issues.map(({ text, href }) => ({ text, href }))
      }
    })
  }

  for (const { index, entry } of lines) {
    await state.updateEntryAt(request, h, ['commodityLines'], index, {
      ...entry,
      numberOfAnimalsQuantity: values[animalsField(index)],
      ...(packagesApply(entry.commodityCode)
        ? { numberOfPackages: values[packagesField(index)] }
        : {})
    })
  }
  const { scope } = await state.get(request, h)
  return h.redirect(kit.nextTarget(request, page, scope))
}

export const routes = kit.pageRoutes(page, { get, post })
