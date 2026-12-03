import { cancelAmendControl, sharedCopy } from '../kit.js'
import { pagePath } from '../paths.js'
import { notificationActionSlugs } from '../notification-action-slugs.js'

/**
 * The Delete notification button of a journey's review.
 *
 * @param {object} journey - the journey being reviewed.
 * @returns {object} the button's text, delete page and warning style.
 */
export const deleteButtonFor = (journey) => ({
  text: sharedCopy.notificationActions.delete.text,
  href: pagePath(journey.journeyId, notificationActionSlugs.delete),
  classes: 'govuk-button--warning'
})

/**
 * The secondary Cancel amend button that ends the review of an amendment.
 *
 * @param {object} journey - the journey being reviewed.
 * @returns {object | null} the button's text, cancel-amendment page and
 * secondary style, or nothing when the journey is not being amended.
 */
export const cancelAmendButtonFor = (journey) => {
  const cancelAmend = cancelAmendControl(journey)
  return cancelAmend
    ? { ...cancelAmend, classes: 'govuk-button--secondary' }
    : null
}
