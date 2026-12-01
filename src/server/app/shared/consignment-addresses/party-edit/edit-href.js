import { pagePath } from '../../paths.js'
import { withReturnMarker, withTrail } from '../../kit.js'

export const partyEditHref = (journeyId, party, returnSlug, trail) =>
  withTrail(
    withReturnMarker(pagePath(journeyId, party.editSlug), returnSlug),
    trail
  )
