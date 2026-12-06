import { journeyCopy } from '../journey-copy/journey-copy.js'
import crypto from 'node:crypto'

import { insAddAddressUrl } from '../../../../../../../common/helpers/ins-address-book-urls.js'
import { journeyLogArguments } from '../../../../../../../common/helpers/logging/journey-log-arguments.js'
import {
  addedAddressBannerCookie,
  addressHandshakeTokensCookie
} from '../../../../../../engine/persistence/session.js'
import { fulfilmentIdForParty } from './parties.js'

export const JOURNEY_TYPE = 'gbn-ag-germinal-products'

export const ADDRESS_LANDING_PARAM = 'landing'

export const ADDRESS_LANDING = Object.freeze({
  SELECT: 'select',
  RETURN: 'return',
  CANCEL: 'cancel'
})

const HANDSHAKE_TOKEN_BYTES = 16

export const handshakeErrorMessage = (handshakeErrors, code) => {
  if (code === 'not-found') {
    return handshakeErrors.notFound
  }
  if (code === 'unavailable') {
    return handshakeErrors.unavailable
  }
  return undefined
}

const handshakeTokenMap = (request) =>
  request.state[addressHandshakeTokensCookie()] ?? {}

const storeHandshakeToken = (request, h, fulfilmentId, token) => {
  h.state(addressHandshakeTokensCookie(), {
    ...handshakeTokenMap(request),
    [fulfilmentId]: token
  })
}

export const verifyHandshakeToken = (request, fulfilmentId, token) => {
  if (!token) {
    return false
  }
  return handshakeTokenMap(request)[fulfilmentId] === token
}

export const clearHandshakeToken = (request, h, fulfilmentId) => {
  const map = { ...handshakeTokenMap(request) }
  delete map[fulfilmentId]
  if (Object.keys(map).length === 0) {
    h.unstate(addressHandshakeTokensCookie())
    return
  }
  h.state(addressHandshakeTokensCookie(), map)
}

export const setAddedAddressBanner = (h, addressName) => {
  h.state(addedAddressBannerCookie(), { name: addressName })
}

export const takeAddedAddressBanner = (request, h) => {
  const added = request.state[addedAddressBannerCookie()]
  if (!added) {
    return null
  }
  h.unstate(addedAddressBannerCookie())
  const { title, text } = journeyCopy.addressHandshake.addedBanner
  return {
    titleText: title,
    text: text(added.name)
  }
}

export const issueInsAddAddressUrl = (
  request,
  h,
  { notificationId, party }
) => {
  const fulfilmentId = fulfilmentIdForParty(party)
  if (!fulfilmentId) {
    request.logger.warn(
      ...journeyLogArguments(
        {
          journeyId: notificationId,
          journeyType: JOURNEY_TYPE,
          partyId: party.id
        },
        'No address book fulfilment id for party, add-address hand-off not offered'
      )
    )
    return undefined
  }

  const token = crypto.randomBytes(HANDSHAKE_TOKEN_BYTES).toString('hex')
  storeHandshakeToken(request, h, fulfilmentId, token)

  return insAddAddressUrl({
    'journey-type': JOURNEY_TYPE,
    'notification-id': notificationId,
    'fulfilment-id': fulfilmentId,
    'handshake-token': token
  })
}
