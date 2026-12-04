import { journeyEventFields } from '../../../../../../../../../common/helpers/logging/log-fields.js'
import { messageNaming } from '../../../../../../../../../common/helpers/logging/message-naming.js'
import Boom from '@hapi/boom'

import * as state from '../../../../../../../../engine/index.js'
import * as kit from '../../../../../../../../shared/kit.js'
import * as commodities from '../../../../../../services/commodities/index.js'
import { entriesNotOfCode } from '../../lines.js'
import { commodityQuestionPath } from '../../commodity-question-detour.js'

const afterRemoval = (request, h, kept, commodityCode, renderSurvivors) => {
  if (kept.length === 0) {
    request.logger.info(
      journeyEventFields({
        journeyId: request.params.journeyId,
        reason: 'last-commodity-removed'
      }),
      messageNaming('Redirected to the commodity question', { commodityCode })
    )
    return h.redirect(commodityQuestionPath(request))
  }
  return renderSurvivors()
}

const honourSettledRemoval = (request, h, stored, renderSurvivors, details) => {
  request.logger.warn(
    journeyEventFields({ journeyId: request.params.journeyId }),
    messageNaming(
      'A removal named an entry the selection no longer holds: the page is shown as it now stands',
      details
    )
  )
  return stored.length === 0
    ? h.redirect(commodityQuestionPath(request))
    : renderSurvivors()
}

export const postRemove = async (
  request,
  h,
  commodityCode,
  lineKeyOf,
  renderSurvivors
) => {
  const { answers } = await state.get(request, h)
  const stored = answers.commodityLines ?? []
  if (!stored.some((entry) => entry.commodityCode === commodityCode)) {
    return honourSettledRemoval(request, h, stored, renderSurvivors, {
      commodityCode
    })
  }

  const kept = entriesNotOfCode(stored, commodityCode)
  await state.reconcileEntriesAt(
    request,
    h,
    ['commodityLines'],
    lineKeyOf,
    kept
  )
  return afterRemoval(request, h, kept, commodityCode, renderSurvivors)
}

export const postRemoveSpecies = async (
  request,
  h,
  key,
  lineKeyOf,
  renderSurvivors
) => {
  const { answers } = await state.get(request, h)
  const stored = answers.commodityLines ?? []
  const line = stored.find((entry) => lineKeyOf(entry) === key)
  if (line === undefined) {
    return honourSettledRemoval(request, h, stored, renderSurvivors, { key })
  }
  if (!commodities.listsSpeciesIndividually(line.commodityCode)) {
    kit.logRefusal(request, {
      reason: 'no-species-for-key',
      key,
      commodityCode: line.commodityCode
    })
    return Boom.badRequest()
  }

  const kept = stored.filter((entry) => lineKeyOf(entry) !== key)
  await state.reconcileEntriesAt(
    request,
    h,
    ['commodityLines'],
    lineKeyOf,
    kept
  )
  return afterRemoval(request, h, kept, line.commodityCode, renderSurvivors)
}
