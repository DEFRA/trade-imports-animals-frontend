import { dashboardPath, hubRoutePath } from '../../../../../../shared/paths.js'
import { TEMPLATES } from '../../config.js'
import {
  rowEntry,
  taskRowsOfSection
} from '../../../../../../flow/navigation.js'
import { journeySections } from '../../../../../../flow/journey-flow.js'
import { pageGatePasses } from '../../../../../../flow/gates.js'
import * as state from '../../../../../../engine/index.js'
import { FULFILLED, NA } from '../../../../../../bridge/status/index.js'
import { rowStatus } from '../../../../../../flow/section-status.js'
import { hubPage } from './page.js'
import {
  journeyStrip,
  pageRouteOptions,
  sharedCopy,
  TRAIL_START,
  withTrail
} from '../../../../../../shared/kit.js'
import { copyFor } from '../../../../../../shared/copy.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

const view = `${TEMPLATES}/features/hub/template`

const copy = copyFor({ en, cy })

const COMPLETE_TAG = {
  tag: { text: copy.statuses.complete, classes: 'govuk-tag--green' }
}
const TO_DO_TAG = {
  tag: { text: copy.statuses.toDo, classes: 'govuk-tag--blue' }
}

const statusTag = (status) => (status === FULFILLED ? COMPLETE_TAG : TO_DO_TAG)

const fromOverview = (href) => withTrail(href, [TRAIL_START.overview])

const somePageOpens = (row, scope) =>
  row.pages.some((page) => pageGatePasses(page, scope))

const isHiddenRow = (row, status, scope) =>
  row.conditional && (status === NA || !somePageOpens(row, scope))

const buildRowItem = (row, answers, scope, evaluation, journeyId) => {
  const { title, hint } = copy.rows[row.id]
  const status = rowStatus(row, answers, scope.inScope, evaluation)
  if (isHiddenRow(row, status, scope)) {
    return null
  }
  return {
    title: { text: title },
    ...(hint ? { hint: { text: hint } } : {}),
    href: fromOverview(rowEntry(row, scope, journeyId)),
    status: statusTag(status)
  }
}

const buildGroups = (answers, scope, evaluation, journeyId) =>
  journeySections()
    .map((section) => ({ section, rows: taskRowsOfSection(section) }))
    .filter(({ rows }) => rows.length > 0)
    .map(({ section, rows }) => ({
      id: section.id,
      caption: copy.groups[section.id],
      items: rows
        .map((row) => buildRowItem(row, answers, scope, evaluation, journeyId))
        .filter(Boolean)
    }))

const handler = async (request, h) => {
  const { journeyId } = request.params
  const { journey, answers, scope, evaluation } = await state.get(request, h)

  return h.view(view, {
    pageTitle: copy.title,
    heading: copy.title,
    copy,
    sharedCopy,
    journeyStrip: journeyStrip(journey),
    groups: buildGroups(answers, scope, evaluation, journeyId),
    dashboardHref: dashboardPath()
  })
}

export const routes = [
  {
    method: 'GET',
    path: hubRoutePath(),
    options: pageRouteOptions(hubPage),
    handler
  }
]
