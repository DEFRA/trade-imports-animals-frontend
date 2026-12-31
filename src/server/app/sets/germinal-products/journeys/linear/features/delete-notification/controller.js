import { journeyLogArguments } from '../../../../../../../common/helpers/logging/journey-log-arguments.js'
import {
  dashboardPath,
  pagePath,
  pageRoutePath
} from '../../../../../../shared/paths.js'
import { TEMPLATES } from '../../config.js'
import * as state from '../../../../../../engine/index.js'
import { softDeleteJourney } from '../../../../../../engine/journey.js'
import { HTTP_STATUS_INTERNAL_SERVER_ERROR } from '../../../../../../lib/http-status.js'
import * as kit from '../../../../../../shared/kit.js'
import { copyFor } from '../../../../../../shared/copy.js'
import { reviewHref } from '../check-answers/review-href.js'
import { currentSetId } from '../../../../../../shared/set-context.js'
import { germinalSummaryRowsFor } from '../commodities/summary-figures.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'
import { deleteNotificationPage as page } from './page.js'

const view = `${TEMPLATES}/features/delete-notification/template`
const copy = copyFor({ en, cy })
const deleteSummaryRows = germinalSummaryRowsFor(copy)

export const DELETE_REFUSAL = Object.freeze({
  notDeletable: 'not-deletable',
  journeyNotFound: 'journey-not-found'
})

const deletable = (journey) =>
  journey.status === state.DRAFT ||
  journey.status === state.SUBMITTED ||
  journey.status === state.AMEND

const redirectDeleteRefused = (request, h, { journeyId, status }, reason) => {
  request.logger.info(
    ...journeyLogArguments(
      { journeyId, reason, status, setId: currentSetId() },
      'Delete refused'
    )
  )
  return h.redirect(dashboardPath())
}

const render = async (
  h,
  journey,
  answers,
  evaluation,
  { recoverableError = false } = {}
) => {
  const viewHref = reviewHref(journey.journeyId)
  return h.view(view, {
    ...kit.base(copy.title, {
      backLink: viewHref,
      journey,
      recoverableError,
      showJourneyStrip: false
    }),
    heading: copy.title,
    copy,
    summaryRows: await deleteSummaryRows(journey, answers, evaluation),
    deleteAction: pagePath(journey.journeyId, page.slug),
    viewHref
  })
}

const get = async (request, h) => {
  const { journey, answers, evaluation } = await state.get(request, h)
  return deletable(journey)
    ? render(h, journey, answers, evaluation)
    : redirectDeleteRefused(request, h, journey, DELETE_REFUSAL.notDeletable)
}

const post = async (request, h) => {
  const { journey, answers, evaluation } = await state.get(request, h)
  if (!deletable(journey)) {
    return redirectDeleteRefused(
      request,
      h,
      journey,
      DELETE_REFUSAL.notDeletable
    )
  }

  const { failure, value: deleted } = await kit.recoverableSave(
    request,
    () => softDeleteJourney(request, h, request.params.journeyId),
    async () => {
      const response = await render(h, journey, answers, evaluation, {
        recoverableError: true
      })
      return response.code(HTTP_STATUS_INTERNAL_SERVER_ERROR)
    }
  )
  if (failure) {
    return failure
  }

  return deleted
    ? h.redirect(`${dashboardPath()}?deleted=1`)
    : redirectDeleteRefused(
        request,
        h,
        { journeyId: request.params.journeyId },
        DELETE_REFUSAL.journeyNotFound
      )
}

export const routes = [
  {
    method: 'GET',
    path: pageRoutePath(page.slug),
    options: kit.pageRouteOptions(page),
    handler: get
  },
  {
    method: 'POST',
    path: pageRoutePath(page.slug),
    options: kit.pageRouteOptions(page),
    handler: post
  }
]
