import * as state from '../../../../../../engine/index.js'
import {
  CYA_SLUG,
  errorSummary,
  journeyStrip,
  pageRoutes,
  sharedCopy,
  trailBackLink,
  trailPlus
} from '../../../../../../shared/kit.js'
import { dashboardPath, pagePath } from '../../../../../../shared/paths.js'
import { copyFor } from '../../../../../../shared/copy.js'
import { partiesFromStoredAnswers } from '../../../../../../shared/consignment-addresses/frozen-parties.js'
import { anchorsOf } from '../../../../../../shared/review-page/card-errors.js'
import { reviewPageCopy } from '../../../../../../shared/review-page/review-copy.js'
import { recordReviewed } from '../../../../../../shared/review-page/reviewed.js'
import {
  cancelAmendButtonFor,
  deleteButtonFor
} from '../../../../../../shared/review-page/review-buttons.js'
import { viewHeaderFor } from '../../../../../../shared/review-page/view-header.js'
import { PARTIES } from '../addresses/parties.js'
import { declarationPage } from '../declaration/page.js'
import { documentScanCardErrors } from './document-scan-errors.js'
import { notificationViewPage as page } from './page.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'
import { buildSections } from './view-model/index.js'
import {
  incompleteCardErrors,
  reviewErrorAnchorHref,
  withCardErrors
} from './view-model/review-cards.js'
import { storedAndSpeciesErrorsOf } from './view-model/stored-and-species-errors.js'

const view = 'shared/review-page/template'

const copy = copyFor({ en, cy })

const reviewErrorSummary = (cardErrors, { disableAutoFocus, pageAnchors }) =>
  errorSummary(cardErrors, {
    href: (key) => reviewErrorAnchorHref(key, pageAnchors),
    disableAutoFocus
  })

const cardErrorsOf = async ({
  request,
  answers,
  storedAnswers,
  scope,
  evaluation,
  refused
}) => ({
  ...(await storedAndSpeciesErrorsOf(request, {
    answers,
    storedAnswers,
    evaluation
  })),
  ...(await documentScanCardErrors(request, answers, {
    includePending: refused
  })),
  ...incompleteCardErrors(answers, scope, evaluation)
})

const submittedViewHeader = (journey) =>
  journey.status === state.SUBMITTED ? viewHeaderFor(copy, journey) : null

const renderReview = async (
  request,
  h,
  { journey, answers, storedAnswers, scope, evaluation },
  { recoverableError = false } = {}
) => {
  const readOnly = journey.status === state.SUBMITTED
  const refused = request.query.refused === '1'
  const cardErrors = readOnly
    ? {}
    : await cardErrorsOf({
        request,
        answers,
        storedAnswers,
        scope,
        evaluation,
        refused
      })
  const sections = withCardErrors(
    await buildSections({
      answers,
      scope,
      evaluation,
      journeyId: journey.journeyId,
      changeLinkTrail: trailPlus(request, CYA_SLUG),
      readOnly,
      parties: await partiesFromStoredAnswers(PARTIES, answers)
    }),
    cardErrors
  )
  const header = submittedViewHeader(journey)
  const title = header ? header.reference : copy.title
  return h.view(view, {
    pageTitle: title,
    heading: title,
    copy,
    reviewPageCopy,
    sharedCopy,
    concurrencyToken: journey.concurrencyToken,
    declarationHref: pagePath(journey.journeyId, declarationPage.slug),
    journeyStrip: header ? null : journeyStrip(journey),
    viewHeader: header,
    errorSummary: reviewErrorSummary(cardErrors, {
      disableAutoFocus: !refused,
      pageAnchors: anchorsOf(sections)
    }),
    sections,
    readOnly,
    recoverableError,
    deleteButton:
      journey.status === state.AMEND ? deleteButtonFor(journey) : null,
    cancelAmendButton: cancelAmendButtonFor(journey),
    backLink: trailBackLink(request, { fallback: dashboardPath() })
  })
}

export const renderNotificationView = async (
  request,
  h,
  { recoverableError = false } = {}
) => renderReview(request, h, await state.get(request, h), { recoverableError })

const renderAndRecordReviewed = async (request, h) => {
  const current = await state.get(request, h)
  const { journey } = current
  const response = await renderReview(request, h, current)
  if (journey.status !== state.SUBMITTED) {
    await recordReviewed(request, h, journey)
  }
  return response
}

export const routes = pageRoutes(page, { get: renderAndRecordReviewed })
