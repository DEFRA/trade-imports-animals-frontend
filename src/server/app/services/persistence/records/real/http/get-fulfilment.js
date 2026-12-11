import { statusCodes } from '../../../../../../common/constants/status-codes.js'
import { currentOrganisationId } from '../../../../../../common/helpers/organisation-id.js'
import { currentSetId } from '../../../../../shared/set-context.js'
import { notificationsUrl } from '../config.js'
import {
  journeyEventFields,
  responseStatusFields
} from '../../../../../../common/helpers/logging/log-fields.js'
import { messageNaming } from '../../../../../../common/helpers/logging/message-naming.js'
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
        ...responseStatusFields(response.status),
        ...journeyEventFields({ journeyId })
      },
      messageNaming('Backend refused fulfilment read', {
        organisationId: currentOrganisationId()
      })
    )
    return undefined
  }
  const fulfilment = await (
    await refuseUnlessOk(operation, response, { journeyId })
  ).json()
  if (fulfilment.category !== currentSetId()) {
    logger.warn(
      journeyEventFields({ journeyId }),
      messageNaming(
        'Backend returned a notification of another set, answered as not found',
        {
          organisationId: currentOrganisationId(),
          category: fulfilment.category,
          setId: currentSetId()
        }
      )
    )
    return undefined
  }
  return fulfilment
}
