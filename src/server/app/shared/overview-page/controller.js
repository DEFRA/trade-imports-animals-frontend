import { dashboardPath, hubRoutePath, pagePath } from '../paths.js'
import { rowEntry, taskRowsOfSection } from '../../flow/navigation.js'
import { journeySections } from '../../flow/journey-flow.js'
import { pageGatePasses } from '../../flow/gates.js'
import * as state from '../../engine/index.js'
import { FULFILLED, NA } from '../../bridge/status/index.js'
import { rowStatus } from '../../flow/section-status.js'
import { invalidRowIds } from '../../flow/stored-answers.js'
import {
  journeyStrip,
  pageRouteOptions,
  sharedCopy,
  TRAIL_START,
  withTrail
} from '../kit.js'

const statusTag = (copy, status, invalid) =>
  status === FULFILLED && !invalid
    ? { tag: { text: copy.statuses.complete, classes: 'govuk-tag--green' } }
    : { tag: { text: copy.statuses.toDo, classes: 'govuk-tag--blue' } }

const fromOverview = (href) => withTrail(href, [TRAIL_START.overview])

const somePageOpens = (row, scope) =>
  row.pages.some((page) => pageGatePasses(page, scope))

const isHiddenRow = (row, status, scope) =>
  row.conditional && (status === NA || !somePageOpens(row, scope))

const buildRowItem = (
  copy,
  row,
  { answers, scope, evaluation, journeyId, invalidRows }
) => {
  const { title, hint } = copy.rows[row.id]
  const status = rowStatus(row, answers, scope.inScope, evaluation)
  if (isHiddenRow(row, status, scope)) {
    return null
  }
  return {
    title: { text: title },
    ...(hint ? { hint: { text: hint } } : {}),
    href: fromOverview(rowEntry(row, scope, journeyId)),
    status: statusTag(copy, status, invalidRows.has(row.id))
  }
}

const buildGroups = (copy, task) =>
  journeySections()
    .map((section) => ({ section, rows: taskRowsOfSection(section) }))
    .filter(({ rows }) => rows.length > 0)
    .map(({ section, rows }) => ({
      id: section.id,
      caption: copy.groups[section.id],
      items: rows.map((row) => buildRowItem(copy, row, task)).filter(Boolean)
    }))

/**
 * The overview page of a set: the task list grouped by section, each row's
 * status, the commodity totals and the link to the review.
 *
 * @param {object} binding
 * @param {object} binding.copy - the set's overview copy.
 * @param {string} binding.view - the set's overview template.
 * @param {object} binding.page - the overview page of the set.
 * @param {object} binding.reviewPage - the review page the overview links to.
 * @param {Function} binding.commodityTotalsOf - `(answers, evaluation) =>
 * object`, the totals the set's template shows.
 * @returns {{ routes: object[] }}
 */
export const overviewPageController = ({
  copy,
  view,
  page,
  reviewPage,
  commodityTotalsOf
}) => {
  const handler = async (request, h) => {
    const { journeyId } = request.params
    const { journey, answers, storedAnswers, scope, evaluation } =
      await state.get(request, h)
    const invalidRows = await invalidRowIds(answers, {
      request,
      storedAnswers
    })

    return h.view(view, {
      pageTitle: copy.title,
      heading: copy.title,
      copy,
      sharedCopy,
      journeyStrip: journeyStrip(journey),
      commodityTotals: commodityTotalsOf(answers, evaluation),
      groups: buildGroups(copy, {
        answers,
        scope,
        evaluation,
        journeyId,
        invalidRows
      }),
      reviewHref: fromOverview(pagePath(journeyId, reviewPage.slug)),
      dashboardHref: dashboardPath()
    })
  }

  return {
    routes: [
      {
        method: 'GET',
        path: hubRoutePath(),
        options: pageRouteOptions(page),
        handler
      }
    ]
  }
}
