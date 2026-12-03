import * as state from '../../../../../../engine/index.js'
import {
  HTTP_STATUS_BAD_REQUEST,
  HTTP_STATUS_INTERNAL_SERVER_ERROR
} from '../../../../../../lib/http-status.js'
import { exactTotalOf } from '../../../../../../lib/count-total.js'
import { hasErrors } from '../../../../../../lib/validate/index.js'
import { copyFor } from '../../../../../../shared/copy.js'
import { speciesLabel } from '../../../../../../shared/commodity-search-page/species-label.js'
import {
  hasAnyCommodityLine,
  linesOf
} from '../../../../../../shared/consignment-details-page/lines.js'
import {
  buildChangeableCommoditiesTable,
  buildSelectedCommodityRows
} from '../../../../../../shared/consignment-details-page/view-model/selected-commodity-rows.js'
import { buildCommodityGroups } from '../../../../../../shared/consignment-details-page/view-model/commodity-groups.js'
import * as kit from '../../../../../../shared/kit.js'
import { pagePath } from '../../../../../../shared/paths.js'
import { listsSpeciesIndividually } from '../../../../services/commodities/index.js'
import { TEMPLATES } from '../../config.js'
import { commodityQuestionHref } from './commodity-question-detour.js'
import {
  IDENTIFIER_FIELDS,
  IDENTIFIER_FIELD_KINDS
} from './identified-species.js'
import {
  identificationValidation,
  identifierFieldOf
} from './identification-validation.js'
import { consignmentDetailsPage, identificationPage as page } from './page.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

export const meta = {
  ...page,
  collects: [],
  validation: identificationValidation
}

const view = `${TEMPLATES}/features/commodities/identification`

const localisedCopy = copyFor({ en, cy })
const copy = localisedCopy.identification
const selectedCommoditiesCopy = localisedCopy.selectedCommodities

const textField = (name, index, values, errors) => {
  const id = identifierFieldOf(name, index)
  return {
    kind: 'text',
    id,
    label: copy[name].label,
    value: values[id],
    errorMessage: kit.fieldError(errors, id)
  }
}

const dateField = (name, index, values, errors) => {
  const id = identifierFieldOf(name, index)
  return {
    kind: 'date',
    picker: kit.dateField(id, {
      label: copy[name].label,
      hint: copy.dateHint,
      value: values[id],
      error: errors[id]
    })
  }
}

const panelOf = ({ index, entry }, values, errors, changeCountHref) => {
  const label = speciesLabel(entry)
  return {
    index,
    anchor: `identification-panel-${index}`,
    title: label,
    changeCountHref,
    formHeading: copy.formHeading(label),
    fields: IDENTIFIER_FIELDS.map((name) =>
      IDENTIFIER_FIELD_KINDS[name] === 'date'
        ? dateField(name, index, values, errors)
        : textField(name, index, values, errors)
    )
  }
}

const buildSections = (lines, values, errors, changeCountHref) =>
  buildCommodityGroups(lines).map(({ heading, lines: groupLines }) => ({
    heading,
    panels: groupLines.map((line) =>
      panelOf(line, values, errors, changeCountHref)
    )
  }))

const withQuantityTotal = (row) => ({
  ...row,
  count: exactTotalOf(row.lines.map(({ entry }) => entry.quantity)) ?? ''
})

const selectedTableOf = (lines, addHref) =>
  buildChangeableCommoditiesTable(
    buildSelectedCommodityRows(lines, listsSpeciesIndividually).map(
      withQuantityTotal
    ),
    selectedCommoditiesCopy,
    selectedCommoditiesCopy.quantity,
    copy.summary,
    addHref
  )

const render = (
  request,
  h,
  { journey, lines, values, errors = {}, recoverableError = false }
) => {
  const addHref = commodityQuestionHref(request, page)
  const changeCountHref = kit.pushTrail(
    request,
    pagePath(request.params.journeyId, consignmentDetailsPage.slug),
    page.slug
  )
  return h.view(view, {
    ...kit.base(copy.title, {
      backLink: kit.trailBackLink(request),
      journey,
      page,
      surface: 'display',
      recoverableError
    }),
    copy,
    selectedCommoditiesCopy,
    selectedTable: selectedTableOf(lines, addHref),
    addHref,
    errorSummary: kit.errorSummary(errors),
    sections: buildSections(lines, values, errors, changeCountHref)
  })
}

const skipWhenNoCommodityLine = (request, { answers, evaluation, scope }) => {
  if (hasAnyCommodityLine(answers, evaluation)) {
    return null
  }
  request.logger.info(
    { journeyId: request.params.journeyId },
    'Identification details skipped: the notification holds no commodity line to identify'
  )
  return kit.nextTargetKeepingTrail(request, page, scope)
}

const get = async (request, h) => {
  const current = await state.get(request, h)
  const skipped = skipWhenNoCommodityLine(request, current)
  if (skipped) {
    return h.redirect(skipped)
  }
  const { answers, evaluation, journey } = current
  return render(request, h, {
    journey,
    lines: linesOf(answers, evaluation),
    values: identificationValidation.fromAnswers(answers)
  })
}

const post = async (request, h) => {
  const current = await state.get(request, h)
  const skipped = skipWhenNoCommodityLine(request, current)
  if (skipped) {
    return h.redirect(skipped)
  }
  const { answers, evaluation, journey } = current
  const lines = linesOf(answers, evaluation)
  const {
    values,
    answers: identifierAnswers,
    errors
  } = await identificationValidation.onSubmit(request.payload ?? {}, { lines })
  if (hasErrors(errors)) {
    return render(request, h, { journey, lines, values, errors }).code(
      HTTP_STATUS_BAD_REQUEST
    )
  }
  const { value: committed, failure } = await kit.recoverableSave(
    request,
    () =>
      state.commit(request, h, {
        commodityLines: lines.map(({ index, entry }) => ({
          ...entry,
          ...identifierAnswers[index]
        }))
      }),
    () =>
      render(request, h, {
        journey,
        lines,
        values,
        recoverableError: true
      }).code(HTTP_STATUS_INTERNAL_SERVER_ERROR)
  )
  return failure ?? h.redirect(kit.nextTarget(request, page, committed.scope))
}

export const routes = kit.pageRoutes(page, { get, post })
