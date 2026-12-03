import * as state from '../../../../../../engine/index.js'
import { HTTP_STATUS_INTERNAL_SERVER_ERROR } from '../../../../../../lib/http-status.js'
import { exactTotalOf } from '../../../../../../lib/count-total.js'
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
import { lineFieldOf } from '../../../../../../shared/consignment-details-page/view-model/values.js'
import * as kit from '../../../../../../shared/kit.js'
import { pagePath } from '../../../../../../shared/paths.js'
import { listsSpeciesIndividually } from '../../../../services/commodities/index.js'
import { TEMPLATES } from '../../config.js'
import { commodityQuestionHref } from './commodity-question-detour.js'
import {
  IDENTIFIER_FIELDS,
  IDENTIFIER_FIELD_KINDS
} from './identified-species.js'
import { consignmentDetailsPage, identificationPage as page } from './page.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

export const meta = { ...page, collects: [] }

const view = `${TEMPLATES}/features/commodities/identification`

const localisedCopy = copyFor({ en, cy })
const copy = localisedCopy.identification
const selectedCommoditiesCopy = localisedCopy.selectedCommodities

const fieldOf = (name, index) => lineFieldOf({ name }, index)

const emptyAnswerOf = (kind) => (kind === 'date' ? {} : '')

const savedAnswersOf = (entry) =>
  Object.fromEntries(
    IDENTIFIER_FIELDS.map((name) => [
      name,
      entry[name] ?? emptyAnswerOf(IDENTIFIER_FIELD_KINDS[name])
    ])
  )

const postedText = (payload, name) => (payload[name] ?? '').toString().trim()

const postedAnswerOf = (payload, name, index) =>
  IDENTIFIER_FIELD_KINDS[name] === 'date'
    ? kit.readDateAnswer(payload, fieldOf(name, index))
    : postedText(payload, fieldOf(name, index))

const postedAnswersOf = (payload, index) =>
  Object.fromEntries(
    IDENTIFIER_FIELDS.map((name) => [
      name,
      postedAnswerOf(payload, name, index)
    ])
  )

const textField = (name, index, answers) => ({
  kind: 'text',
  id: fieldOf(name, index),
  label: copy[name].label,
  value: answers[name]
})

const dateField = (name, index, answers) => ({
  kind: 'date',
  picker: kit.dateField(fieldOf(name, index), {
    label: copy[name].label,
    hint: copy.dateHint,
    value: answers[name]
  })
})

const panelOf = ({ index, entry }, answers, changeCountHref) => {
  const label = speciesLabel(entry)
  return {
    index,
    anchor: `identification-panel-${index}`,
    title: label,
    changeCountHref,
    formHeading: copy.formHeading(label),
    fields: IDENTIFIER_FIELDS.map((name) =>
      IDENTIFIER_FIELD_KINDS[name] === 'date'
        ? dateField(name, index, answers)
        : textField(name, index, answers)
    )
  }
}

const buildSections = (lines, answersOf, changeCountHref) =>
  buildCommodityGroups(lines).map(({ heading, lines: groupLines }) => ({
    heading,
    panels: groupLines.map((line) =>
      panelOf(line, answersOf(line), changeCountHref)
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
  { journey, lines, answersOf, recoverableError = false }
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
    sections: buildSections(lines, answersOf, changeCountHref)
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

const patchOf = (lines, payload) => ({
  commodityLines: lines.map(({ index, entry }) => ({
    ...entry,
    ...postedAnswersOf(payload, index)
  }))
})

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
    answersOf: ({ entry }) => savedAnswersOf(entry)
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
  const payload = request.payload ?? {}
  const { value: committed, failure } = await kit.recoverableSave(
    request,
    () => state.commit(request, h, patchOf(lines, payload)),
    () =>
      render(request, h, {
        journey,
        lines,
        answersOf: ({ index }) => postedAnswersOf(payload, index),
        recoverableError: true
      }).code(HTTP_STATUS_INTERNAL_SERVER_ERROR)
  )
  return failure ?? h.redirect(kit.nextTarget(request, page, committed.scope))
}

export const routes = kit.pageRoutes(page, { get, post })
