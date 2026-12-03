import { createPath, dashboardPath, pagePath, pageRoutePath } from '../paths.js'
import * as state from '../../engine/index.js'
import { base, pageRouteOptions } from '../kit.js'
import { organisationIdOf } from '../../../common/helpers/organisation-id.js'

const view = 'shared/confirmation-page/template'

/**
 * The confirmation page of a set, shown once the notification is submitted.
 *
 * @param {object} binding
 * @param {object} binding.page - the confirmation page of the set.
 * @param {object} binding.copy - the set's confirmation copy.
 * @param {object} binding.declarationPage - the page an unsubmitted
 * notification is sent back to.
 * @param {Function} binding.outstandingItems - `(answers, evaluation) => string[]`,
 * what the trader still has to do.
 * @returns {{ routes: object[] }}
 */
export const confirmationPageController = ({
  page,
  copy,
  declarationPage,
  outstandingItems
}) => {
  const get = async (request, h) => {
    const { journey, answers, evaluation } = await state.get(request, h)
    if (journey.status !== state.SUBMITTED) {
      request.logger.info(
        {
          journeyId: journey.journeyId,
          status: journey.status,
          organisationId: organisationIdOf(request),
          refusal: 'not-submitted'
        },
        'Confirmation refused'
      )
      return h.redirect(pagePath(journey.journeyId, declarationPage.slug))
    }
    return h.view(view, {
      ...base(copy.title, { journey, showJourneyStrip: false }),
      copy,
      referenceNumber: journey.journeyId,
      outstandingItems: outstandingItems(answers, evaluation),
      dashboardHref: dashboardPath(),
      createAction: createPath()
    })
  }

  return {
    routes: [
      {
        method: 'GET',
        path: pageRoutePath(page.slug),
        options: pageRouteOptions(page),
        handler: get
      }
    ]
  }
}
