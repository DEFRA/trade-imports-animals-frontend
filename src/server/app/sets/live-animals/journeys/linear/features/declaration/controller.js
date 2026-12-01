import { journeyEventFields } from '../../../../../../../common/helpers/logging/log-fields.js'
import { messageNaming } from '../../../../../../../common/helpers/logging/message-naming.js'
import { pagePath } from '../../../../../../shared/paths.js'
import { TEMPLATES } from '../../config.js'
import * as state from '../../../../../../engine/index.js'
import {
  HTTP_STATUS_BAD_REQUEST,
  HTTP_STATUS_INTERNAL_SERVER_ERROR
} from '../../../../../../lib/http-status.js'
import {
  compose,
  formatMomentAsLongDay,
  requiredOneOf,
  validate
} from '../../../../../../lib/validate/index.js'
import * as kit from '../../../../../../shared/kit.js'
import { copyFor } from '../../../../../../shared/copy.js'
import { confirmationPage } from '../confirmation/page.js'
import { declarationPage as page } from './page.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'
import { isReviewRefused } from '../check-answers/refusal.js'
import { reviewHref } from '../check-answers/review-href.js'
import { reviewedConcurrencyToken as reviewedConcurrencyTokenOf } from '../check-answers/reviewed.js'

export const DECLARATION_REFUSAL = Object.freeze({
  alreadySubmitted: 'already-submitted',
  openedBeforeReview: 'opened-before-review',
  unknownStep: 'unknown-step',
  changedSinceReview: 'changed-since-review',
  reviewNotRecorded: 'review-not-recorded',
  reviewRefused: 'review-refused',
  notReadyToSubmit: 'not-ready-to-submit'
})

export const meta = { ...page, collects: ['declaration'] }
const view = `${TEMPLATES}/features/declaration/template`

const copy = copyFor({ en, cy })

const fields = compose(
  requiredOneOf('declaration', ['confirmed'], copy.errors.declarationRequired)
)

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

const postedConcurrencyToken = (payload) =>
  payload.concurrencyToken == null || payload.concurrencyToken === ''
    ? undefined
    : Number(payload.concurrencyToken)

const logRefusalAndRedirect = (request, h, { journey, refusal, target }) => {
  request.logger.info(
    journeyEventFields({ journeyId: journey.journeyId, reason: refusal }),
    messageNaming('Declaration refused', {
      status: journey.status,
      concurrencyToken: journey.concurrencyToken,
      postedConcurrencyToken: postedConcurrencyToken(request.payload ?? {})
    })
  )
  return h.redirect(target)
}

const get = async (request, h) => {
  const { journey } = await state.get(request, h)
  if (journey.status === state.SUBMITTED) {
    return logRefusalAndRedirect(request, h, {
      journey,
      refusal: DECLARATION_REFUSAL.alreadySubmitted,
      target: pagePath(journey.journeyId, confirmationPage.slug)
    })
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
          target: reviewHref(journey.journeyId, { changed: true })
        })
      }
    }
    throw error
  }
}

const declare = async (request, h, journey, reviewedConcurrencyToken) => {
  const payload = request.payload
  const values = { declaration: payload.declaration ?? '' }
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

const post = async (request, h) => {
  const reviewStep = 'review'
  const declareStep = 'declare'
  const { journey } = await state.get(request, h)
  if (journey.status === state.SUBMITTED) {
    return logRefusalAndRedirect(request, h, {
      journey,
      refusal: DECLARATION_REFUSAL.alreadySubmitted,
      target: pagePath(journey.journeyId, confirmationPage.slug)
    })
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
      target: reviewHref(journey.journeyId, { changed: true })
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
  return declare(request, h, journey, reviewedConcurrencyToken)
}

export const routes = kit.pageRoutes(page, { get, post })
