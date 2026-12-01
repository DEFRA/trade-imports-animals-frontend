import { statusCodes } from '../../../../../../common/constants/status-codes.js'
import { currentOrganisationId } from '../../../../../../common/helpers/organisation-id.js'
import { currentSetId } from '../../../../../shared/set-context.js'
import { notificationsUrl } from '../config.js'
import { journeyReferenceFields } from '../journey-reference-fields.js'
import { refuseUnlessOk, requestBackend } from './send.js'
import { logger } from '../logger.js'

export const getFulfilment = async (journeyId) => {
  const operation = 'get-fulfilment'
  const response = await requestBackend(
    operation,
    `${notificationsUrl}/${journeyId}/fulfilments`,
    { method: 'GET' }
  )
  if (response.status === statusCodes.notFound) {
    return undefined
  }
  if (response.status === statusCodes.forbidden) {
    logger.warn(
      {
        ...journeyReferenceFields(journeyId),
        organisationId: currentOrganisationId()
      },
      'Backend refused fulfilment read for the organisation'
    )
    return undefined
  }
  const fulfilment = await (
    await refuseUnlessOk(operation, response, { journeyId })
  ).json()
  if (fulfilment.category !== currentSetId()) {
    logger.warn(
      {
        ...journeyReferenceFields(journeyId),
        organisationId: currentOrganisationId(),
        category: fulfilment.category,
        setId: currentSetId()
      },
      'Backend returned a notification of another set, answered as not found'
    )
    return undefined
  }
  return fulfilment
}
