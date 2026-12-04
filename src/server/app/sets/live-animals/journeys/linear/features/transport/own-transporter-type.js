import { journeyEventFields } from '../../../../../../../common/helpers/logging/log-fields.js'
import { messageNaming } from '../../../../../../../common/helpers/logging/message-naming.js'
import { pagePath } from '../../../../../../shared/paths.js'
import * as state from '../../../../../../engine/index.js'
import * as kit from '../../../../../../shared/kit.js'
import { transporterAddPage } from './page.js'
import { chosenTransporterType } from './transporter-add-session.js'

export const OWN_TRANSPORTER_TYPE_REDIRECT_MESSAGE =
  'Redirected to the transporter type question: the stored transporter type does not match'

export const redirectUnlessOwnTransporterType = async (
  request,
  h,
  transporterType
) => {
  const { journey, answers, flowOnlyAnswers } = await state.get(request, h)
  const intendedTransporterType =
    chosenTransporterType(flowOnlyAnswers) ?? answers.transporterType
  if (intendedTransporterType === transporterType) {
    return undefined
  }
  request.logger.info(
    journeyEventFields({
      journeyId: journey.journeyId,
      reason: 'not-own-transporter-type'
    }),
    messageNaming(OWN_TRANSPORTER_TYPE_REDIRECT_MESSAGE, {
      transporterType,
      storedTransporterType: intendedTransporterType ?? 'none'
    })
  )
  return h.redirect(
    kit.carryTrail(
      request,
      pagePath(journey.journeyId, transporterAddPage.slug)
    )
  )
}
