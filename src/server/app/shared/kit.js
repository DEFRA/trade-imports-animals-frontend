import { dashboardPath, hubPath, pagePath, pageRoutePath } from './paths.js'
import {
  AMEND,
  DELETED,
  DRAFT,
  isStaleConcurrencyRefusal,
  SUBMITTED
} from '../engine/index.js'
import { nextStepLanding } from '../flow/navigation.js'
import {
  journeyLayout,
  journeySectionCaption,
  journeyStripLabel,
  journeyActionSlugs,
  journeyReviewSlug
} from '../flow/journey-flow.js'
import { copyFor } from './copy.js'
import { copy as sharedEn } from './copy.en.js'
import { copy as sharedCy } from './copy.cy.js'
import { isRecoverableBackendError } from '../services/persistence/records/errors.js'
import { journeyLogArguments } from '../../common/helpers/logging/journey-log-arguments.js'
import { carryTrail, pushTrail, readReturnMarker } from './trail.js'
import { isBlank } from '../lib/answered.js'

export {
  carryTrail,
  pushTrail,
  readReturnMarker,
  requestTrail,
  TRAIL_START,
  trailBackLink,
  trailPlus,
  withReturnMarker,
  withTrail
} from './trail.js'

export const routeOptions = { auth: 'session' }

/**
 * The options for a route that renders a page.
 *
 * @param {{ maturity?: string }} page - the page descriptor from its feature's `page.js`.
 * @returns {{ auth: string, app: { page: object } }} the route options.
 */
export const pageRouteOptions = (page) => ({ ...routeOptions, app: { page } })

export const sharedCopy = copyFor({ en: sharedEn, cy: sharedCy })

export const SURFACES = Object.freeze({
  form: 'govuk-grid-column-two-thirds',
  display: 'govuk-grid-column-full'
})

export const surfaceClass = (surface) => {
  if (!Object.hasOwn(SURFACES, surface)) {
    throw new Error(
      `Unknown surface '${surface}'. Expected one of: ${Object.keys(SURFACES).join(', ')}`
    )
  }
  return SURFACES[surface]
}

const STRIP_STATUS = {
  [DRAFT]: {
    text: sharedCopy.journeyStrip.draft,
    classes: 'govuk-tag--blue'
  },
  [SUBMITTED]: {
    text: sharedCopy.journeyStrip.submitted,
    classes: 'govuk-tag--green'
  },
  [AMEND]: {
    text: sharedCopy.journeyStrip.amend,
    classes: 'govuk-tag--yellow'
  },
  [DELETED]: {
    text: sharedCopy.journeyStrip.deleted,
    classes: 'govuk-tag--grey'
  }
}

export const cancelAmendControl = (journey) =>
  journey.status === AMEND
    ? {
        href: pagePath(journey.journeyId, journeyActionSlugs().cancelAmend),
        text: sharedCopy.journeyStrip.cancelAmend
      }
    : undefined

/**
 * The status strip shown above a journey page's caption and heading. Its
 * reference reads "<label> - <journey id>" when the set supplies a strip label,
 * and the bare journey id otherwise.
 *
 * @param {object} [journey] - the journey, or none.
 * @param {object} [options]
 * @param {boolean} [options.offerCancelAmend] - offer Cancel amend while the
 * journey is being amended. Defaults to true.
 * @returns {object|null} the strip view model, or null without a journey.
 */
export const journeyStrip = (journey, { offerCancelAmend = true } = {}) => {
  if (!journey) {
    return null
  }
  const label = journeyStripLabel()
  return {
    reference: label ? `${label} - ${journey.journeyId}` : journey.journeyId,
    status: STRIP_STATUS[journey.status],
    cancelAmend: offerCancelAmend ? cancelAmendControl(journey) : undefined
  }
}

const anchorHref = (field) => `#${field}`

/**
 * The error summary view model.
 *
 * @param {object} [fieldErrors] - map of key to message. Empty means no summary.
 * @param {object} [options]
 * @param {(key: string) => string} [options.href] - builds the link for a key.
 * Defaults to the in-page anchor `#key`; pass a builder when the entries link
 * somewhere else, such as another page.
 * @param {boolean} [options.disableAutoFocus] - keep the caret where it is
 * instead of moving it to the summary. Set it on a page that renders the
 * summary without the user having just been refused.
 * @returns {object|null} the summary view model, or null when there are no
 * errors.
 */
export const errorSummary = (
  fieldErrors,
  { href = anchorHref, disableAutoFocus } = {}
) => {
  const entries = Object.entries(fieldErrors ?? {})
  if (entries.length === 0) {
    return null
  }
  return {
    titleText: sharedCopy.errorSummary.title,
    disableAutoFocus,
    errorList: entries.map(([field, text]) => ({ text, href: href(field) }))
  }
}

export const fieldError = (fieldErrors, field) =>
  fieldErrors?.[field] ? { text: fieldErrors[field] } : undefined

export const REFUSAL_LOG_MESSAGE = 'Answer refused, page shown again'
export const UNOPENED_PAGE_LOG_MESSAGE =
  'Save and continue opened the page that asks for a missing earlier answer'
export const STALE_SAVE_LOG_MESSAGE =
  'Save refused: the notification changed since the page was shown'
export const SAVE_FALLBACK_LOG_MESSAGE =
  'Save failed on a recoverable backend error, fallback response sent'

/**
 * Logs a refusal once, at info unless `level` says otherwise. The error codes
 * are the field keys, never the messages.
 *
 * @param {object} request - the request being answered.
 * @param {object} [options] - other keys (ids, the values decided about) are
 * named in `tenant.message`, except an `organisationId`, written as `tenant.id`.
 * @param {string} [options.reason] - the named reason, logged as `event.reason`.
 * @param {'info'|'warn'} [options.level='info'] - the pino level to log at.
 * @param {object} [options.fieldErrors] - map of field key to the message the
 * page shows (may be empty). Only for a refusal that is not the user's own
 * input (a state refusal, a tampered post, another service refusing), never
 * for errors the user can correct on the form.
 */
export const logRefusal = (
  request,
  { fieldErrors = {}, level = 'info', reason, ...details } = {}
) =>
  request.logger[level](
    ...journeyLogArguments(
      {
        journeyId: request.params.journeyId,
        reason,
        ...details,
        errorCodes: Object.keys(fieldErrors)
      },
      REFUSAL_LOG_MESSAGE
    )
  )

export const HUB_EXIT_FIELD = 'exit'
export const HUB_EXIT_VALUE = 'hub'

/**
 * The save choice a request carries: whether Save and return to overview was
 * pressed.
 *
 * @param {object} request - the request being answered.
 * @returns {{ hubExit: boolean }} the save choice.
 */
export const requestSaveChoice = (request) => ({
  hubExit: request.payload?.[HUB_EXIT_FIELD] === HUB_EXIT_VALUE
})

/**
 * The save choice carried by a returned form.
 *
 * @param {object} returnedForm - the returned form values.
 * @returns {{ hubExit: boolean }} the save choice.
 */
export const returnedSaveChoice = (returnedForm) => ({
  hubExit: returnedForm[HUB_EXIT_FIELD] === HUB_EXIT_VALUE
})

export const hubExitTarget = (
  request,
  { saveChoice = requestSaveChoice(request) } = {}
) => (saveChoice.hubExit ? hubPath(request.params.journeyId) : null)

/**
 * Where a sub-page sends the trader back to the page that opened it.
 *
 * @param {object} request - the request being answered.
 * @param {string[]} allowedSlugs - the page slugs allowed to open this
 * sub-page.
 * @returns {string|null} the path of the page the request's return marker
 * names, carrying the request's trail, else null.
 */
export const hubEntryReturn = (request, allowedSlugs) => {
  const { honouredSlug } = readReturnMarker(request, allowedSlugs)
  return honouredSlug
    ? carryTrail(request, pagePath(request.params.journeyId, honouredSlug))
    : null
}

const nextPagePath = (request, page, scope) => {
  const { journeyId } = request.params
  const landing = nextStepLanding(page.id, scope, journeyId)
  if (!landing) {
    return pagePath(journeyId, journeyReviewSlug())
  }
  if (landing.unopened) {
    request.logger.info(
      ...journeyLogArguments(
        {
          journeyId,
          savedPageId: page.id,
          unopenedPageId: landing.unopened.pageId,
          missingAnswerIds: landing.unopened.missingAnswerIds
        },
        UNOPENED_PAGE_LOG_MESSAGE
      )
    )
  }
  return landing.path
}

/**
 * Where a valid save on a page goes next.
 *
 * @param {object} request - the request being answered.
 * @param {object} page - the page being saved.
 * @param {object} scope - the journey's scope.
 * @param {object} [options]
 * @param {{ hubExit: boolean }} [options.saveChoice] - the save choice to
 * follow. Defaults to the request's own.
 * @returns {string} the overview's path when Save and return to overview was
 * pressed, else the next page that applies, else the review's path, carrying
 * the request's trail plus the page saved. A next page that needs a required
 * earlier answer that is missing gives the page that asks for it, logged once.
 */
export const nextTarget = (request, page, scope, { saveChoice } = {}) =>
  hubExitTarget(request, { saveChoice }) ??
  pushTrail(request, nextPagePath(request, page, scope), page.slug)

/**
 * Where a page goes next, carrying the request's trail unchanged rather than joining it.
 *
 * @param {object} request - the request being answered.
 * @param {object} page - the page being skipped or saved.
 * @param {object} scope - the journey's scope.
 * @param {object} [options]
 * @param {{ hubExit: boolean }} [options.saveChoice] - the save choice to
 * follow. Defaults to the request's own.
 * @returns {string} the overview's path when Save and return to overview was
 * pressed, else the next page that applies, else the review's path, carrying
 * the request's trail unchanged. A next page that needs a required earlier
 * answer that is missing gives the page that asks for it, logged once.
 */
export const nextTargetKeepingTrail = (
  request,
  page,
  scope,
  { saveChoice } = {}
) =>
  hubExitTarget(request, { saveChoice }) ??
  carryTrail(request, nextPagePath(request, page, scope))

/**
 * The chrome every journey page shares.
 *
 * @param {string} title - the page title.
 * @param {object} [options]
 * @param {object} [options.page] - the page identity. Supply it and the view
 * gains the `caption` naming the section of the journey the page belongs to;
 * omit it on a page the journey deliberately leaves uncaptioned.
 * @param {string} [options.surface] - a key of `SURFACES` naming the width of
 * the content column. Defaults to `form`, the reading measure; an unknown
 * surface throws.
 * @param {boolean} [options.showJourneyStrip] - false leaves the status strip off the page.
 * @param {{ titleText: string, text: string }|null} [options.successBanner] -
 * the success banner the view carries. Defaults to none.
 * @returns {object} the common view model.
 */
export const base = (
  title,
  {
    backLink,
    journey,
    journeyId = journey?.journeyId,
    page,
    recoverableError = false,
    offerCancelAmend = true,
    showJourneyStrip = true,
    successBanner = null,
    surface = 'form'
  } = {}
) => {
  const hasJourney = journeyId != null
  return {
    layout: journeyLayout(),
    pageTitle: title,
    caption: journeySectionCaption(page?.id),
    backLink,
    homeUrl: dashboardPath(),
    hubHref: hasJourney ? hubPath(journeyId) : undefined,
    journeyStrip: showJourneyStrip
      ? journeyStrip(journey, { offerCancelAmend })
      : null,
    concurrencyToken: journey?.concurrencyToken ?? null,
    sharedCopy,
    recoverableError,
    successBanner,
    contentColumnClass: surfaceClass(surface)
  }
}

const SHARED_LAYOUT = 'shared/layout.njk'

export const setlessBase = (title) => ({
  layout: SHARED_LAYOUT,
  pageTitle: title,
  homeUrl: '/',
  journeyStrip: null,
  concurrencyToken: null,
  sharedCopy,
  recoverableError: false,
  successBanner: null,
  contentColumnClass: SURFACES.form
})

/**
 * Runs a save and answers a recoverable backend failure with the page's
 * fallback, logging the fallback taken at info, with the failure as `err`
 * unless its refusal was logged when it was raised.
 *
 * @param {object} request - the request being answered.
 * @param {() => Promise<*>} saveThunk - makes the save.
 * @param {(error: Error) => *} onRecoverableFailure - builds the response for a
 * recoverable backend failure, from the failure itself.
 * @param {object} [ids] - ids named in `tenant.message`, except an
 * `organisationId`, written as `tenant.id`.
 * @returns {Promise<{value: *}|{failure: *}>} the save's value, or the
 * fallback's response as `failure`.
 */
export const recoverableSave = async (
  request,
  saveThunk,
  onRecoverableFailure,
  ids = {}
) => {
  try {
    return { value: await saveThunk() }
  } catch (error) {
    if (isStaleConcurrencyRefusal(error)) {
      throw error
    }
    if (isRecoverableBackendError(error)) {
      request.logger.info(
        ...journeyLogArguments(
          { journeyId: request.params.journeyId, err: error, ...ids },
          SAVE_FALLBACK_LOG_MESSAGE
        )
      )
      return { failure: await onRecoverableFailure(error) }
    }
    throw error
  }
}

const redirectOnStaleAction = (post) => async (request, h) => {
  try {
    return await post(request, h)
  } catch (error) {
    if (isStaleConcurrencyRefusal(error)) {
      request.logger.info(
        ...journeyLogArguments(
          {
            journeyId: request.params.journeyId,
            postedConcurrencyToken: request.payload?.concurrencyToken
          },
          STALE_SAVE_LOG_MESSAGE
        )
      )
      const query = request.url.searchParams
      query.set('staleAction', '1')
      return h.redirect(`${request.path}?${query.toString()}`)
    }
    throw error
  }
}

export const pageRoutes = (page, { get, post }) => [
  {
    method: 'GET',
    path: pageRoutePath(page.slug),
    options: pageRouteOptions(page),
    handler: get
  },
  ...(post
    ? [
        {
          method: 'POST',
          path: pageRoutePath(page.slug),
          options: pageRouteOptions(page),
          handler: redirectOnStaleAction(post)
        }
      ]
    : [])
]

export const readDateAnswer = (payload, name) => {
  const raw = String(payload[name] ?? '').trim()
  if (raw === '') {
    return { day: '', month: '', year: '' }
  }
  const match = /^(?<day>\d{1,2})\/(?<month>\d{1,2})\/(?<year>\d{4})$/.exec(raw)
  if (!match) {
    return raw
  }
  const { day, month, year } = match.groups
  return { day, month, year }
}

/** A stored `{ day, month, year }` as `d/m/yyyy` text. Text is returned unchanged. */
export const dateTextOf = (value) =>
  typeof value === 'string'
    ? value
    : [value?.day, value?.month, value?.year]
        .map((part) => String(part ?? '').trim())
        .filter(Boolean)
        .join('/')

export const dayMonthYearText = (value) =>
  isBlank(value) ? null : dateTextOf(value)

/**
 * The view model for a date-picker text field. The form group always carries
 * the house date-picker class.
 *
 * @param {string} name
 * @param {object} [options]
 * @param {string} [options.label] - the label text.
 * @param {string} [options.hint] - the hint text. No hint shows when absent.
 * @param {string|{day?: string, month?: string, year?: string}} [options.value]
 * the answer, shown as `d/m/yyyy` text.
 * @param {string} [options.error] - the error message text. No error shows
 * when absent.
 * @param {string} [options.minDate] - the earliest date as `d/m/yyyy` text,
 * never a Date.
 * @param {string} [options.maxDate] - the latest date as `d/m/yyyy` text.
 * @param {string} [options.formGroupClasses] - extra classes for the form
 * group, added after the house date-picker class.
 * @param {string} [options.labelClasses] - classes for the label. The GOV.UK
 * small label unless the page asks for another.
 * @returns {object} the view model for the MoJ date picker macro.
 */
export const dateField = (
  name,
  {
    label,
    hint,
    value = {},
    error,
    minDate,
    maxDate,
    formGroupClasses,
    labelClasses = 'govuk-label--s'
  } = {}
) => {
  return {
    id: name,
    name,
    classes: 'govuk-input--width-10',
    label: { text: label, classes: labelClasses },
    hint: hint ? { text: hint } : undefined,
    errorMessage: error ? { text: error } : undefined,
    value: dateTextOf(value),
    minDate,
    maxDate,
    formGroup: {
      classes: ['app-date-picker', formGroupClasses].filter(Boolean).join(' ')
    }
  }
}
