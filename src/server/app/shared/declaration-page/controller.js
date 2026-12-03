import { pagePath } from '../paths.js'
import * as state from '../../engine/index.js'
import {
  HTTP_STATUS_BAD_REQUEST,
  HTTP_STATUS_INTERNAL_SERVER_ERROR
} from '../../lib/http-status.js'
import {
  compose,
  formatMomentAsLongDay,
  requiredOneOf,
  validate
} from '../../lib/validate/index.js'
import * as kit from '../kit.js'
import { copyFor } from '../copy.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'
import { reviewHref } from '../review-page/review-href.js'
import { reviewedConcurrencyToken as reviewedConcurrencyTokenOf } from '../review-page/reviewed.js'

export const DECLARATION_REFUSAL = Object.freeze({
  alreadySubmitted: 'already-submitted',
  openedBeforeReview: 'opened-before-review',
  unknownStep: 'unknown-step',
  changedSinceReview: 'changed-since-review',
  reviewNotRecorded: 'review-not-recorded',
  reviewRefused: 'review-refused',
  notReadyToSubmit: 'not-ready-to-submit'
})

const view = 'shared/declaration-page/template'

const copy = copyFor({ en, cy })

const postedConcurrencyToken = (payload) =>
  payload.concurrencyToken == null || payload.concurrencyToken === ''
    ? undefined
    : Number(payload.concurrencyToken)

const logRefusalAndRedirect = (request, h, { journey, refusal, target }) => {
  request.logger.info(
    {
      journeyId: journey.journeyId,
      status: journey.status,
      refusal,
      concurrencyToken: journey.concurrencyToken,
      postedConcurrencyToken: postedConcurrencyToken(request.payload ?? {})
    },
    'Declaration refused'
  )
  return h.redirect(target)
}

const render = (
  h,
  journey,
  reviewedConcurrencyToken,
  values,
  { errors = {}, recoverableError = false } = {}
) =>
  h.view(view, {
    ...kit.base(copy.title, {
      backLink: pagePath(journey.journeyId, kit.CYA_SLUG),
      journey,
      showJourneyStrip: false,
      recoverableError
    }),
    concurrencyToken: reviewedConcurrencyToken,
    copy,
    submissionDate: formatMomentAsLongDay(new Date()),
    values,
    errors,
    errorSummary: kit.errorSummary(errors)
  })

const redirectAlreadySubmitted = (request, h, journey, confirmationPage) =>
  logRefusalAndRedirect(request, h, {
    journey,
    refusal: DECLARATION_REFUSAL.alreadySubmitted,
    target: pagePath(journey.journeyId, confirmationPage.slug)
  })

const handleGet = (confirmationPage) => async (request, h) => {
  const { journey } = await state.get(request, h)
  if (journey.status === state.SUBMITTED) {
    return redirectAlreadySubmitted(request, h, journey, confirmationPage)
  }
  return logRefusalAndRedirect(request, h, {
    journey,
    refusal: DECLARATION_REFUSAL.openedBeforeReview,
    target: reviewHref(journey.journeyId)
  })
}

const submitDeclaration = async (
  request,
  h,
  journey,
  reviewedConcurrencyToken,
  values
) => {
  try {
    return await kit.recoverableSave(
      request,
      async () => {
        await state.commit(request, h, values)
        return state.submitJourney(request, h, {
          concurrencyToken: reviewedConcurrencyToken
        })
      },
      () =>
        render(h, journey, reviewedConcurrencyToken, values, {
          recoverableError: true
        }).code(HTTP_STATUS_INTERNAL_SERVER_ERROR)
    )
  } catch (error) {
    if (state.isStaleConcurrencyRefusal(error)) {
      return {
        failure: logRefusalAndRedirect(request, h, {
          journey,
          refusal: DECLARATION_REFUSAL.changedSinceReview,
          target: reviewHref(journey.journeyId, { staleAction: true })
        })
      }
    }
    throw error
  }
}

const declare = async (
  request,
  h,
  { journey, reviewedConcurrencyToken, confirmationPage }
) => {
  const payload = request.payload
  const values = { declaration: payload.declaration ?? '' }
  const fields = compose(
    requiredOneOf('declaration', ['confirmed'], copy.errors.declarationRequired)
  )
  const { errors } = validate(fields, payload)
  if (errors) {
    return render(h, journey, reviewedConcurrencyToken, values, {
      errors
    }).code(HTTP_STATUS_BAD_REQUEST)
  }

  const { value: result, failure } = await submitDeclaration(
    request,
    h,
    journey,
    reviewedConcurrencyToken,
    values
  )
  if (failure) {
    return failure
  }

  if (!result.ok) {
    return logRefusalAndRedirect(request, h, {
      journey,
      refusal: DECLARATION_REFUSAL.notReadyToSubmit,
      target: reviewHref(journey.journeyId, { refused: true })
    })
  }
  return h.redirect(pagePath(journey.journeyId, confirmationPage.slug))
}

const handlePost =
  ({ confirmationPage, isReviewRefused }) =>
  async (request, h) => {
    const reviewStep = 'review'
    const declareStep = 'declare'
    const { journey } = await state.get(request, h)
    if (journey.status === state.SUBMITTED) {
      return redirectAlreadySubmitted(request, h, journey, confirmationPage)
    }

    const payload = request.payload ?? {}
    if (payload.step !== reviewStep && payload.step !== declareStep) {
      return logRefusalAndRedirect(request, h, {
        journey,
        refusal: DECLARATION_REFUSAL.unknownStep,
        target: reviewHref(journey.journeyId)
      })
    }

    const reviewedConcurrencyToken = postedConcurrencyToken(payload)
    if (reviewedConcurrencyToken !== journey.concurrencyToken) {
      return logRefusalAndRedirect(request, h, {
        journey,
        refusal: DECLARATION_REFUSAL.changedSinceReview,
        target: reviewHref(journey.journeyId, { staleAction: true })
      })
    }
    if (
      reviewedConcurrencyToken !==
      (await reviewedConcurrencyTokenOf(request, journey.journeyId))
    ) {
      return logRefusalAndRedirect(request, h, {
        journey,
        refusal: DECLARATION_REFUSAL.reviewNotRecorded,
        target: reviewHref(journey.journeyId)
      })
    }

    if (await isReviewRefused(request, h)) {
      return logRefusalAndRedirect(request, h, {
        journey,
        refusal: DECLARATION_REFUSAL.reviewRefused,
        target: reviewHref(journey.journeyId, { refused: true })
      })
    }

    if (payload.step === reviewStep) {
      return render(h, journey, reviewedConcurrencyToken, {
        declaration: ''
      })
    }
    return declare(request, h, {
      journey,
      reviewedConcurrencyToken,
      confirmationPage
    })
  }

/**
 * The declaration page of a set: a review step that records nothing, then the
 * declaration itself, which submits the notification.
 *
 * @param {object} binding
 * @param {object} binding.page - the declaration page of the set.
 * @param {object} binding.confirmationPage - the page a submission goes on to.
 * @param {Function} binding.isReviewRefused - `(request, h) => Promise<boolean>`,
 * whether the set's review still refuses Continue.
 * @returns {{ meta: object, routes: object[] }}
 */
export const declarationPageController = ({
  page,
  confirmationPage,
  isReviewRefused
}) => ({
  meta: { ...page, collects: ['declaration'] },
  routes: kit.pageRoutes(page, {
    get: handleGet(confirmationPage),
    post: handlePost({ confirmationPage, isReviewRefused })
  })
})
