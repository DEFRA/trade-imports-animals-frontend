import { pagePath } from '../paths.js'
import * as kit from '../kit.js'

export const commodityQuestionDetour = ({ commoditiesPage, openerPages }) => {
  const commoditiesPagePath = (request) =>
    pagePath(request.params.journeyId, commoditiesPage.slug)

  const commodityQuestionPath = (request) =>
    kit.carryTrail(request, commoditiesPagePath(request))

  const commodityQuestionHref = (request, opener) =>
    kit.carryTrail(
      request,
      kit.withReturnMarker(commoditiesPagePath(request), opener.slug)
    )

  const commodityQuestionReturn = (request) => {
    const { honouredSlug } = kit.readReturnMarker(
      request,
      openerPages.map((opener) => opener.slug)
    )
    return honouredSlug
      ? {
          honouredReturn: kit.carryTrail(
            request,
            pagePath(request.params.journeyId, honouredSlug)
          )
        }
      : {}
  }

  return {
    commodityQuestionPath,
    commodityQuestionHref,
    commodityQuestionReturn
  }
}
