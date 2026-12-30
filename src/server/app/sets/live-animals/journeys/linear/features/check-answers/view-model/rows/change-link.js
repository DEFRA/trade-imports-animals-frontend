import { pagePath } from '../../../../../../../../shared/paths.js'
import { withTrail } from '../../../../../../../../shared/kit.js'
import {
  pageOfObligation,
  slugOfPage
} from '../../../../../../../../flow/dispatch.js'
import { copyFor } from '../../../../../../../../shared/copy.js'
import { copy as en } from '../../copy/copy.en.js'
import { copy as cy } from '../../copy/copy.cy.js'

const copy = copyFor({ en, cy })

/**
 * The path of the page with `slug`, carrying the review trail.
 *
 * @param {{ journeyId: string, changeLinkTrail: string[] }} changeContext - the
 * journey and the trail the link carries.
 * @param {string} slug - the page the link opens.
 * @returns {string} the page path with its trail.
 */
export const pageHrefWithTrail = ({ journeyId, changeLinkTrail }, slug) =>
  withTrail(pagePath(journeyId, slug), changeLinkTrail)

export const changeHref = (changeContext, obligationId) =>
  pageHrefWithTrail(changeContext, slugOfPage(pageOfObligation(obligationId)))

/**
 * The Change action linking to the page with `slug`.
 *
 * @param {{ journeyId: string, changeLinkTrail: string[] }} changeContext - the
 * journey and the trail the link carries.
 * @param {string} slug - the page the link opens.
 * @param {string} visuallyHiddenText - the text only a screen reader hears.
 */
export const changeAction = (changeContext, slug, visuallyHiddenText) => ({
  items: [
    {
      href: pageHrefWithTrail(changeContext, slug),
      text: copy.change,
      visuallyHiddenText
    }
  ]
})

export const editableActions = ({ readOnly, actions }) =>
  readOnly ? {} : { actions }
