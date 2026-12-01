import * as state from '../../../engine/index.js'
import * as kit from '../../kit.js'
import { lineKey } from '../selection/line-key.js'
import { clearStoredSearchRows } from '../selection/rows.js'

const resolveAndLogHonouredReturn = (request, honouredReturnOf) => {
  const honouredReturn = honouredReturnOf(request)
  if (honouredReturn) {
    request.logger.info(
      { journeyId: request.params.journeyId, honouredReturn },
      'Commodity question saved: returning to the page that opened it'
    )
  }
  return honouredReturn
}

const selectionTarget = (request, page, scope, honouredReturnOf) =>
  kit.hubExitTarget(request) ??
  resolveAndLogHonouredReturn(request, honouredReturnOf) ??
  kit.nextTarget(request, page, scope)

export const commitSelection = async (
  request,
  h,
  rows,
  { page, seedLine, honouredReturnOf }
) => {
  await state.reconcileEntriesAt(
    request,
    h,
    ['commodityLines'],
    lineKey,
    rows.map(seedLine)
  )
  await clearStoredSearchRows(request, h)
  const { scope } = await state.get(request, h)
  return h.redirect(selectionTarget(request, page, scope, honouredReturnOf))
}
