import { DRAFT, SUBMITTED } from '../../engine/index.js'
import { pagePath } from '../paths.js'
import { journeyStrip, sharedCopy } from '../kit.js'
import { notificationActionSlugs } from '../notification-action-slugs.js'
import { formatMomentAsLongDay } from '../../lib/validate/index.js'
import { deleteButtonFor } from './review-buttons.js'

const dateLine = (copy, journey) => {
  const { datedLineFor, instant } =
    journey.status === SUBMITTED
      ? {
          datedLineFor: copy.viewHeader.dateSubmitted,
          instant: journey.submittedAt
        }
      : {
          datedLineFor: copy.viewHeader.dateCreated,
          instant: journey.createdAt
        }
  return instant ? datedLineFor(formatMomentAsLongDay(new Date(instant))) : null
}

const amendAction = (copy, journey) =>
  journey.status === SUBMITTED
    ? {
        text: copy.viewHeader.amend,
        href: pagePath(journey.journeyId, notificationActionSlugs.amend)
      }
    : null

const copyAction = (journey, { besideAmend }) => ({
  text: sharedCopy.notificationActions.copy.text,
  postAction: pagePath(journey.journeyId, notificationActionSlugs.copy),
  classes: besideAmend ? 'govuk-button--secondary' : ''
})

export const CHED_TYPE_CODE = 'C640'

const importReferences = (copy, { journeyId }) => ({
  heading: copy.importReferences.heading,
  warning: {
    text: copy.importReferences.warning,
    iconFallbackText: copy.warningIcon
  },
  rows: [
    {
      key: { text: copy.importReferences.notificationReference },
      value: { text: journeyId }
    },
    {
      key: { text: copy.importReferences.customsDocumentCode },
      value: { text: CHED_TYPE_CODE }
    }
  ]
})

/**
 * The header of a notification's view: its reference, status, date and
 * actions, with the import references.
 *
 * @param {object} copy - the set's review copy: `viewHeader`,
 * `importReferences` and `warningIcon`.
 * @param {object} journey - the journey being viewed.
 * @returns {object | null} the header, or nothing for a journey that is
 * neither a draft nor submitted.
 */
export const viewHeaderFor = (copy, journey) => {
  if (journey.status !== DRAFT && journey.status !== SUBMITTED) {
    return null
  }
  const amend = amendAction(copy, journey)
  return {
    reference: journey.journeyId,
    status: journeyStrip(journey).status,
    dateLine: dateLine(copy, journey),
    actions: {
      amend,
      copy: copyAction(journey, { besideAmend: amend !== null }),
      delete: deleteButtonFor(journey)
    },
    importReferences: importReferences(copy, journey)
  }
}
