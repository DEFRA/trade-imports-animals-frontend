import Boom from '@hapi/boom'

import {
  hubPath,
  pagePath,
  pageRoutePath
} from '../../../../../../../shared/paths.js'
import * as state from '../../../../../../../engine/index.js'
import * as kit from '../../../../../../../shared/kit.js'
import { pageRouteOptions } from '../../../../../../../shared/kit.js'
import { addressesPage } from '../page.js'
import { isRecoverableBackendError } from '../../../../../../../services/persistence/records/errors.js'
import { organisationIdOf } from '../../../../../../../../common/helpers/organisation-id.js'
import {
  eventFields,
  tenantFields
} from '../../../../../../../../common/helpers/logging/log-fields.js'
import { journeyLogArguments } from '../../../../../../../../common/helpers/logging/journey-log-arguments.js'
import { partyForFulfilmentId } from '../party-for-fulfilment-id.js'
import {
  ADDRESS_LANDING,
  ADDRESS_LANDING_PARAM,
  clearHandshakeToken,
  setAddedAddressBanner,
  verifyHandshakeToken
} from '../ins-handshake.js'
import { answerFor, chosenPartyFor } from '../party-picker/selection.js'

const BACK_WITHOUT_LANDING = 'back'

const partyPageHref = (journeyId, party, query = {}) => {
  const path = pagePath(journeyId, party.slug)
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value) {
      params.set(key, value)
    }
  }
  const search = params.toString()
  return search ? `${path}?${search}` : path
}

const logAndRefuse = (
  request,
  { journeyId, fulfilmentId, landing, partyId },
  reason,
  message
) => {
  request.logger.warn(
    ...journeyLogArguments(
      { journeyId, reason, fulfilmentId, landing, partyId },
      'Address return refused'
    )
  )
  return Boom.badRequest(message)
}

const logLanding = (request, { journeyId, ...details }) => {
  request.logger.info(
    ...journeyLogArguments(
      { journeyId, ...details },
      'Returned from the address book'
    )
  )
}

const validLandingOf = (request, returned) => {
  const { addressId, landing } = returned
  if (!landing) {
    return addressId ? ADDRESS_LANDING.SELECT : BACK_WITHOUT_LANDING
  }
  if (!Object.values(ADDRESS_LANDING).includes(landing)) {
    throw logAndRefuse(request, returned, 'unknown-landing', 'Unknown landing')
  }
  if (landing !== ADDRESS_LANDING.CANCEL && !addressId) {
    throw logAndRefuse(request, returned, 'address-missing', 'Missing address')
  }
  return landing
}

const consumeHandshakeToken = (request, h, returned, handshakeToken) => {
  if (!verifyHandshakeToken(request, returned.fulfilmentId, handshakeToken)) {
    throw logAndRefuse(
      request,
      returned,
      'invalid-handshake',
      'Invalid handshake'
    )
  }
  clearHandshakeToken(request, h, returned.fulfilmentId)
}

const readReturnedAddress = async (
  request,
  { journeyId, party, addressId }
) => {
  const organisationId = organisationIdOf(request)
  const returnedAddressIds = { partyId: party.id, addressId }
  try {
    const chosen = await chosenPartyFor(
      organisationId,
      addressId,
      party.addressBookRole
    )
    if (chosen) {
      return { chosen }
    }
    request.logger.info(
      ...journeyLogArguments(
        {
          journeyId,
          reason: 'address-not-found',
          organisationId,
          ...returnedAddressIds
        },
        'Returned address not found, party page shown again'
      )
    )
    return { handshakeError: 'not-found' }
  } catch (error) {
    if (!isRecoverableBackendError(error)) {
      throw error
    }
    request.logger.warn(
      {
        err: error,
        ...eventFields({ journeyId }),
        ...tenantFields({ organisationId, ...returnedAddressIds })
      },
      'Returned address could not be read, party page shown again'
    )
    return { handshakeError: 'unavailable' }
  }
}

const commitCopyOfAddress = (request, h, { journeyId, party, chosen }) =>
  kit.recoverableSave(
    request,
    async () => {
      await state.commit(request, h, {
        [party.id]: answerFor(party, chosen)
      })
    },
    async () =>
      h.redirect(
        partyPageHref(journeyId, party, {
          handshakeError: 'unavailable'
        })
      )
  )

const saveAddressAndLandOnAddressesPageWithBanner = async (
  request,
  h,
  { journeyId, party, addressId, landing, chosen }
) => {
  const { failure: unsaved } = await commitCopyOfAddress(request, h, {
    journeyId,
    party,
    chosen
  })
  if (unsaved) {
    return unsaved
  }
  setAddedAddressBanner(h, chosen.name)
  logLanding(request, { journeyId, partyId: party.id, landing, addressId })
  return h.redirect(pagePath(journeyId, addressesPage.slug))
}

const landOnPartyPageWithBanner = (
  request,
  h,
  { journeyId, party, addressId, landing, chosen }
) => {
  setAddedAddressBanner(h, chosen.name)
  logLanding(request, { journeyId, partyId: party.id, landing, addressId })
  return h.redirect(partyPageHref(journeyId, party))
}

const get = async (request, h) => {
  const returned = {
    journeyId: request.params.journeyId,
    fulfilmentId: request.query['fulfilment-id'] ?? '',
    addressId: request.query.addressId ?? '',
    landing: request.query[ADDRESS_LANDING_PARAM] ?? ''
  }
  const { journeyId } = returned

  const party = partyForFulfilmentId(returned.fulfilmentId)
  if (!party) {
    throw logAndRefuse(
      request,
      returned,
      'unknown-fulfilment',
      'Unknown fulfilment'
    )
  }

  const returnedForParty = { ...returned, partyId: party.id }
  const landing = validLandingOf(request, returnedForParty)
  if (landing === BACK_WITHOUT_LANDING) {
    logLanding(request, { journeyId, partyId: party.id, landing })
    return h.redirect(partyPageHref(journeyId, party))
  }

  consumeHandshakeToken(
    request,
    h,
    returnedForParty,
    request.query['handshake-token'] ?? ''
  )

  if (landing === ADDRESS_LANDING.CANCEL) {
    logLanding(request, { journeyId, partyId: party.id, landing })
    return h.redirect(hubPath(journeyId))
  }

  const { chosen, handshakeError } = await readReturnedAddress(request, {
    ...returned,
    party
  })
  if (handshakeError) {
    return h.redirect(partyPageHref(journeyId, party, { handshakeError }))
  }

  const landed = { ...returned, party, landing, chosen }
  return landing === ADDRESS_LANDING.SELECT
    ? saveAddressAndLandOnAddressesPageWithBanner(request, h, landed)
    : landOnPartyPageWithBanner(request, h, landed)
}

export const routes = [
  {
    method: 'GET',
    path: pageRoutePath('address-return'),
    options: pageRouteOptions(addressesPage),
    handler: get
  }
]
