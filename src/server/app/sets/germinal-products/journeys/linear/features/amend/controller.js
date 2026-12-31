import { REVIEW_SLUG } from '../check-answers/page.js'
import { journeyLogArguments } from '../../../../../../../common/helpers/logging/journey-log-arguments.js'
import {
  dashboardPath,
  pagePath,
  pageRoutePath
} from '../../../../../../shared/paths.js'
import { TEMPLATES } from '../../config.js'
import * as state from '../../../../../../engine/index.js'
import {
  amendableJourney,
  amendJourney
} from '../../../../../../engine/journey.js'
import { organisationIdOf } from '../../../../../../../common/helpers/organisation-id.js'
import { HTTP_STATUS_INTERNAL_SERVER_ERROR } from '../../../../../../lib/http-status.js'
import * as kit from '../../../../../../shared/kit.js'
import { copyFor } from '../../../../../../shared/copy.js'
import { reviewHref } from '../check-answers/review-href.js'
import { currentSetId } from '../../../../../../shared/set-context.js'
import { germinalSummaryRowsFor } from '../commodities/summary-figures.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'
import { amendPage as page } from './page.js'

const view = `${TEMPLATES}/features/amend/template`
const copy = copyFor({ en, cy })
const summaryRowsOf = germinalSummaryRowsFor(copy)

export const AMEND_REFUSAL = Object.freeze({
  notStarted: 'amendment-not-started'
})

const render = async (
  request,
  h,
  journey,
  { recoverableError = false } = {}
) => {
  const { answers, evaluation } = await state.get(request, h)
  return h.view(view, {
    ...kit.base(copy.title, {
      backLink: reviewHref(journey.journeyId),
      journey,
      recoverableError,
      showJourneyStrip: false
    }),
    heading: copy.title,
    copy,
    summaryRows: await summaryRowsOf(journey, answers, evaluation),
    confirmAction: pagePath(journey.journeyId, page.slug),
    goBackHref: reviewHref(journey.journeyId)
  })
}

const redirectNotStarted = (request, h, journeyId) => {
  request.logger.info(
    ...journeyLogArguments(
      {
        journeyId,
        reason: AMEND_REFUSAL.notStarted,
        setId: currentSetId()
      },
      'Amend refused'
    )
  )
  return h.redirect(dashboardPath())
}

const redirectStarted = (request, h, started) => {
  request.logger.info(
    ...journeyLogArguments(
      {
        journeyId: started.journeyId,
        setId: currentSetId(),
        organisationId: organisationIdOf(request)
      },
      'Amendment started'
    )
  )
  return h.redirect(
    kit.withTrail(pagePath(started.journeyId, REVIEW_SLUG), [
      kit.TRAIL_START.dashboard
    ])
  )
}

const get = async (request, h) => {
  const journey = await amendableJourney(request, h, request.params.journeyId)
  return journey ? render(request, h, journey) : h.redirect(dashboardPath())
}

const post = async (request, h) => {
  const { journeyId } = request.params
  const journey = await amendableJourney(request, h, journeyId)
  if (!journey) {
    return h.redirect(dashboardPath())
  }

  const { failure, value: started } = await kit.recoverableSave(
    request,
    () => amendJourney(request, h, journey),
    async () =>
      (await render(request, h, journey, { recoverableError: true })).code(
        HTTP_STATUS_INTERNAL_SERVER_ERROR
      )
  )
  if (failure) {
    return failure
  }

  return started
    ? redirectStarted(request, h, started)
    : redirectNotStarted(request, h, journeyId)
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
