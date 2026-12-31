import { journeyLogArguments } from '../../../../../../../../../common/helpers/logging/journey-log-arguments.js'
import Boom from '@hapi/boom'

import * as state from '../../../../../../../../engine/index.js'
import * as kit from '../../../../../../../../shared/kit.js'
import { listsSpeciesIndividually } from '../../../../../../services/commodities/index.js'
import { lineKey } from '../../search/selection/line-key.js'
import { entriesNotOfCode, holdsCode } from '../../lines.js'
import { commodityQuestionPath } from '../../commodity-question-detour.js'

const afterRemoval = ({ request, h, kept, commodityCode, renderSurvivors }) => {
  if (kept.length === 0) {
    request.logger.info(
      ...journeyLogArguments(
        {
          journeyId: request.params.journeyId,
          reason: 'last-commodity-removed',
          commodityCode
        },
        'Redirected to the commodity question'
      )
    )
    return h.redirect(commodityQuestionPath(request))
  }
  return renderSurvivors()
}

const honourSettledRemoval = ({
  request,
  h,
  stored,
  renderSurvivors,
  details
}) => {
  request.logger.warn(
    ...journeyLogArguments(
      {
        journeyId: request.params.journeyId,
        reason: 'removal-already-settled',
        ...details
      },
      'A removal named an entry the selection no longer holds: the page is shown as it now stands'
    )
  )
  return stored.length === 0
    ? h.redirect(commodityQuestionPath(request))
    : renderSurvivors()
}

const persistRemoval = async ({
  request,
  h,
  kept,
  commodityCode,
  renderSurvivors
}) => {
  await state.reconcileEntriesAt(request, h, ['commodityLines'], lineKey, kept)
  return afterRemoval({ request, h, kept, commodityCode, renderSurvivors })
}

export const postRemove = async ({
  request,
  h,
  commodityCode,
  renderSurvivors
}) => {
  const { answers } = await state.get(request, h)
  const stored = answers.commodityLines ?? []
  if (!holdsCode(stored, commodityCode)) {
    return honourSettledRemoval({
      request,
      h,
      stored,
      renderSurvivors,
      details: { commodityCode }
    })
  }

  return persistRemoval({
    request,
    h,
    kept: entriesNotOfCode(stored, commodityCode),
    commodityCode,
    renderSurvivors
  })
}

export const postRemoveSpecies = async ({
  request,
  h,
  key,
  renderSurvivors
}) => {
  const { answers } = await state.get(request, h)
  const stored = answers.commodityLines ?? []
  const line = stored.find((entry) => lineKey(entry) === key)
  if (line === undefined) {
    return honourSettledRemoval({
      request,
      h,
      stored,
      renderSurvivors,
      details: { key }
    })
  }
  if (!listsSpeciesIndividually(line.commodityCode)) {
    kit.logRefusal(request, {
      reason: 'no-species-for-key',
      key,
      commodityCode: line.commodityCode
    })
    return Boom.badRequest()
  }

  return persistRemoval({
    request,
    h,
    kept: stored.filter((entry) => lineKey(entry) !== key),
    commodityCode: line.commodityCode,
    renderSurvivors
  })
}
