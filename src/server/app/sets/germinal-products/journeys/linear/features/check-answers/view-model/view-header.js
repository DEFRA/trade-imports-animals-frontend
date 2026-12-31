import { journeyCopy } from '../../journey-copy/journey-copy.js'
import { SUBMITTED } from '../../../../../../../engine/index.js'
import { pagePath } from '../../../../../../../shared/paths.js'
import { journeyStrip } from '../../../../../../../shared/kit.js'
import { copyFor } from '../../../../../../../shared/copy.js'
import { notificationActionSlugs } from '../../notification-actions/notification-action-slugs.js'
import { formatMomentAsLongDay } from '../../../../../../../lib/validate/index.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'

const copy = copyFor({ en, cy })

export const CUSTOMS_DOCUMENT_CODE = 'C640'

/**
 * The Delete notification button of a journey's review.
 *
 * @param {object} journey - the journey being reviewed.
 * @returns {object} the button's text, delete page and warning style.
 */
export const deleteButtonFor = (journey) => ({
  text: journeyCopy.notificationActions.delete.text,
  href: pagePath(journey.journeyId, notificationActionSlugs.delete),
  classes: 'govuk-button--warning'
})

const dateLine = ({ submittedAt }) =>
  submittedAt
    ? copy.viewHeader.dateSubmitted(
        formatMomentAsLongDay(new Date(submittedAt))
      )
    : null

const importReferences = ({ journeyId }) => ({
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
      value: { text: CUSTOMS_DOCUMENT_CODE }
    }
  ]
})

/**
 * The header of a submitted notification's view: its reference, status, date
 * and actions, with the import references.
 *
 * @param {object} journey - the journey being viewed.
 * @returns {object | null} the header, or nothing for a journey that is not
 * submitted.
 */
export const viewHeader = (journey) => {
  if (journey.status !== SUBMITTED) {
    return null
  }
  return {
    reference: journey.journeyId,
    status: journeyStrip(journey).status,
    dateLine: dateLine(journey),
    actions: {
      amend: {
        text: copy.viewHeader.amend,
        href: pagePath(journey.journeyId, notificationActionSlugs.amend)
      },
      copy: {
        text: journeyCopy.notificationActions.copy.text,
        postAction: pagePath(journey.journeyId, notificationActionSlugs.copy),
        classes: 'govuk-button--secondary'
      },
      delete: deleteButtonFor(journey)
    },
    importReferences: importReferences(journey)
  }
}
