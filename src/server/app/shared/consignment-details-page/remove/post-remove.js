import Boom from '@hapi/boom'

import * as state from '../../../engine/index.js'
import * as kit from '../../kit.js'
import { lineKey } from '../../commodity-search-page/selection/line-key.js'
import { entriesNotOfCode, holdsCode } from '../lines.js'

const afterRemoval = (
  { request, h, kept, commodityCode, renderSurvivors },
  { commodityQuestionPath }
) => {
  if (kept.length === 0) {
    request.logger.info(
      {
        journeyId: request.params.journeyId,
        reason: 'last-commodity-removed',
        commodityCode
      },
      'Redirected to the commodity question'
    )
    return h.redirect(commodityQuestionPath(request))
  }
  return renderSurvivors()
}

const honourSettledRemoval = (
  { request, h, stored, renderSurvivors, details },
  { commodityQuestionPath }
) => {
  request.logger.warn(
    { journeyId: request.params.journeyId, ...details },
    'A removal named an entry the selection no longer holds: the page is shown as it now stands'
  )
  return stored.length === 0
    ? h.redirect(commodityQuestionPath(request))
    : renderSurvivors()
}

const persistRemoval = async (
  { request, h, kept, commodityCode, renderSurvivors },
  binding
) => {
  await state.reconcileEntriesAt(request, h, ['commodityLines'], lineKey, kept)
  return afterRemoval(
    { request, h, kept, commodityCode, renderSurvivors },
    binding
  )
}

export const postRemove = async (
  binding,
  { request, h, commodityCode, renderSurvivors }
) => {
  const { answers } = await state.get(request, h)
  const stored = answers.commodityLines ?? []
  if (!holdsCode(stored, commodityCode)) {
    return honourSettledRemoval(
      { request, h, stored, renderSurvivors, details: { commodityCode } },
      binding
    )
  }

  return persistRemoval(
    {
      request,
      h,
      kept: entriesNotOfCode(stored, commodityCode),
      commodityCode,
      renderSurvivors
    },
    binding
  )
}

export const postRemoveSpecies = async (
  binding,
  { request, h, key, renderSurvivors }
) => {
  const { answers } = await state.get(request, h)
  const stored = answers.commodityLines ?? []
  const line = stored.find((entry) => lineKey(entry) === key)
  if (line === undefined) {
    return honourSettledRemoval(
      { request, h, stored, renderSurvivors, details: { key } },
      binding
    )
  }
  if (!binding.listsSpeciesIndividually(line.commodityCode)) {
    kit.logRefusal(request, {
      reason: 'no-species-for-key',
      key,
      commodityCode: line.commodityCode
    })
    return Boom.badRequest()
  }

  return persistRemoval(
    {
      request,
      h,
      kept: stored.filter((entry) => lineKey(entry) !== key),
      commodityCode: line.commodityCode,
      renderSurvivors
    },
    binding
  )
}
