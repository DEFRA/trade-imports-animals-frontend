import { REVIEW_SLUG } from './page.js'
import { pagePath } from '../../../../../../shared/paths.js'

export const reviewHref = (
  journeyId,
  { staleAction = false, refused = false } = {}
) => {
  const query = new URLSearchParams()
  if (staleAction) {
    query.set('staleAction', '1')
  }
  if (refused) {
    query.set('refused', '1')
  }
  const search = query.toString()
  return search
    ? `${pagePath(journeyId, REVIEW_SLUG)}?${search}`
    : pagePath(journeyId, REVIEW_SLUG)
}
