import { statusCodes } from '../../../../../../common/constants/status-codes.js'
import { currentSetId } from '../../../../../shared/set-context.js'
import { notificationsUrl } from '../config.js'
import {
  eventFields,
  responseStatusFields
} from '../../../../../../common/helpers/logging/log-fields.js'
import { refuseUnlessOk, refusalIdsFields, requestBackend } from './send.js'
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
        ...eventFields({ journeyId }),
        ...refusalIdsFields()
      },
      'Backend refused fulfilment read'
    )
    return undefined
  }
  const fulfilment = await (
    await refuseUnlessOk(operation, response, { journeyId })
  ).json()
  if (fulfilment.category !== currentSetId()) {
    logger.warn(
      {
        ...eventFields({ journeyId }),
        ...refusalIdsFields({
          category: fulfilment.category,
          setId: currentSetId()
        })
      },
      'Backend returned a notification of another set, answered as not found'
    )
    return undefined
  }
  return fulfilment
}
