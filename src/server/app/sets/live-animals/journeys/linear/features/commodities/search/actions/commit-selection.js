import { journeyEventFields } from '../../../../../../../../../common/helpers/logging/log-fields.js'
import { messageNaming } from '../../../../../../../../../common/helpers/logging/message-naming.js'
import * as state from '../../../../../../../../engine/index.js'
import * as kit from '../../../../../../../../shared/kit.js'
import { commodityQuestionReturn } from '../../commodity-question-detour.js'
import { commoditiesPage } from '../../page.js'
import { lineKey } from '../selection/line-key.js'
import { clearStoredSearchRows } from '../selection/rows.js'

export const seedLine = ({
  commodityCode,
  speciesLatinName,
  speciesCommonName
}) => ({
  commodityCode,
  speciesLatinName,
  ...(speciesCommonName ? { speciesCommonName } : {}),
  numberOfPackages: '',
  numberOfAnimalsQuantity: ''
})

const resolveAndLogHonouredReturn = (request) => {
  const { honouredReturn } = commodityQuestionReturn(request)
  if (honouredReturn) {
    request.logger.info(
      journeyEventFields({ journeyId: request.params.journeyId }),
      messageNaming(
        'Commodity question saved: returning to the page that opened it',
        { honouredReturn }
      )
    )
  }
  return honouredReturn
}

const selectionTarget = (request, scope) =>
  kit.hubExitTarget(request) ??
  resolveAndLogHonouredReturn(request) ??
  kit.nextTarget(request, commoditiesPage, scope)

export const commitSelection = async (request, h, rows) => {
  await state.reconcileEntriesAt(
    request,
    h,
    ['commodityLines'],
    lineKey,
    rows.map(seedLine)
  )
  await clearStoredSearchRows(request, h)
  const { scope } = await state.get(request, h)
  return h.redirect(selectionTarget(request, scope))
}
