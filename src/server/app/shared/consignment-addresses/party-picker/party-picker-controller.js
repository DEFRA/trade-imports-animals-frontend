import { pagePath, pageRoutePath } from '../../paths.js'
import * as state from '../../../engine/index.js'
import {
  HTTP_STATUS_BAD_REQUEST,
  HTTP_STATUS_INTERNAL_SERVER_ERROR
} from '../../../lib/http-status.js'
import * as kit from '../../kit.js'
import { pageRouteOptions } from '../../kit.js'
import { copyFor } from '../../copy.js'
import { copy as sharedEn } from '../../copy.en.js'
import { copy as sharedCy } from '../../copy.cy.js'
import * as addressBook from '../../../services/address-book/index.js'
import { organisationIdOf } from '../../../../common/helpers/organisation-id.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'
import { isSearchAction } from './request-params.js'
import { answerFor, chosenPartyFor } from './selection.js'
import { pickerViewModel } from './view-model/index.js'
import { servedPageOf } from './view-model/pagination.js'
import { FIRST_PAGE, pageAskedFor } from '../../paging.js'
import { errorSummary } from './view-model/error-summary.js'
import { isStubMode } from '../../../../common/services/mode.js'
import {
  issueInsAddAddressUrl,
  handshakeErrorMessage,
  takeAddedAddressBanner
} from '../ins-handshake.js'

const view = 'shared/consignment-addresses/party-picker/party-picker'

const copy = copyFor({ en, cy })
const sharedCopy = copyFor({ en: sharedEn, cy: sharedCy })

const linksToInsAddressBook = () => !isStubMode()

const resultsPageToOpen = (request, party, requestedPage) => {
  const asked = pageAskedFor(requestedPage)
  if (asked !== undefined) {
    return asked
  }
  if (requestedPage !== undefined) {
    request.logger.info(
      {
        journeyId: request.params.journeyId,
        partyId: party.id,
        requestedPage,
        servedPage: FIRST_PAGE
      },
      'Address picker page is not a page number, serving the first page'
    )
  }
  return FIRST_PAGE
}

const pickerRenderer =
  (addressesPage) =>
  async (
    request,
    h,
    orgId,
    journey,
    party,
    {
      query,
      page: requestedPage,
      selectedId,
      error,
      recoverableError = false,
      addAddressHref,
      successBanner = null
    }
  ) => {
    const found = await addressBook.addresses(orgId, {
      query,
      role: party.addressBookRole
    })
    const page = servedPageOf(requestedPage, found.length)
    if (page !== requestedPage) {
      request.logger.info(
        {
          journeyId: journey.journeyId,
          partyId: party.id,
          requestedPage,
          servedPage: page
        },
        'Address picker page is past the last page, serving the last page'
      )
    }
    const selected = await chosenPartyFor(
      orgId,
      selectedId,
      party.addressBookRole
    )
    const effectiveSelectedId = selected ? selected.id : ''
    const trail = kit.requestTrail(request)

    return h.view(view, {
      ...kit.base(party.title, {
        backLink: kit.carryTrail(
          request,
          pagePath(journey.journeyId, addressesPage.slug)
        ),
        journey,
        recoverableError,
        successBanner,
        surface: 'display'
      }),
      heading: party.title,
      description: party.hint,
      pickerCopy: copy,
      errorSummary: errorSummary(error, found.length > 0, sharedCopy),
      addAddressHref,
      picker: pickerViewModel(
        journey,
        party,
        {
          query,
          page,
          selectedId: effectiveSelectedId,
          error,
          found,
          selected,
          trail,
          withViewLinks: linksToInsAddressBook()
        },
        copy
      )
    })
  }

const addAddressLinkIssuer =
  ({ journeyType, fulfilmentIdForParty }) =>
  (request, h, journey, party) =>
    linksToInsAddressBook() &&
    issueInsAddAddressUrl(request, h, {
      notificationId: journey.journeyId,
      party,
      journeyType,
      fulfilmentIdForParty
    })

const getHandler =
  ({ render, issueAddAddressLink }) =>
  (party) =>
  async (request, h) => {
    const { journey, answers } = await state.get(request, h)
    const handshakeError = handshakeErrorMessage(
      copy.handshakeErrors,
      request.query.handshakeError
    )
    const recoverableError = request.query.handshakeError === 'unavailable'
    return render(request, h, organisationIdOf(request), journey, party, {
      query: request.query.q ?? '',
      page: resultsPageToOpen(request, party, request.query.page),
      selectedId:
        request.query.selected ?? answers[party.id]?.pickedFromId ?? '',
      error: handshakeError,
      recoverableError,
      addAddressHref: issueAddAddressLink(request, h, journey, party),
      successBanner: takeAddedAddressBanner(request, h)
    })
  }

const savedTargetOf = (addressesPage, request) =>
  kit.carryTrail(
    request,
    pagePath(request.params.journeyId, addressesPage.slug)
  )

const selectionCommitter =
  ({ render, issueAddAddressLink, addressesPage }) =>
  async (request, h, party, chosen, form) => {
    const { failure } = await kit.recoverableSave(
      request,
      async () => {
        await state.commit(request, h, {
          [party.id]: answerFor(party, chosen)
        })
      },
      async () => {
        const { journey } = await state.get(request, h)
        return (
          await render(request, h, organisationIdOf(request), journey, party, {
            ...form,
            selectedId: chosen.id,
            recoverableError: true,
            addAddressHref: issueAddAddressLink(request, h, journey, party)
          })
        ).code(HTTP_STATUS_INTERNAL_SERVER_ERROR)
      },
      { partyId: party.id, addressId: chosen.id }
    )
    if (failure) {
      return failure
    }

    return h.redirect(savedTargetOf(addressesPage, request))
  }

const postHandler = ({ render, issueAddAddressLink, addressesPage }) => {
  const commitSelection = selectionCommitter({
    render,
    issueAddAddressLink,
    addressesPage
  })

  return (party) => async (request, h) => {
    const payload = request.payload ?? {}
    const query = payload.q ?? ''
    const selectedId = payload.party || payload.selected || ''
    const orgId = organisationIdOf(request)

    if (isSearchAction(payload)) {
      const { journey } = await state.get(request, h)
      return render(request, h, orgId, journey, party, {
        query,
        page: FIRST_PAGE,
        selectedId,
        addAddressHref: issueAddAddressLink(request, h, journey, party)
      })
    }

    if (!selectedId) {
      request.logger.info(
        { journeyId: request.params.journeyId, partyId: party.id },
        'Address picker saved with no address chosen, nothing committed'
      )
      return h.redirect(savedTargetOf(addressesPage, request))
    }

    const chosen = await chosenPartyFor(
      orgId,
      selectedId,
      party.addressBookRole
    )
    if (!chosen) {
      const { journey } = await state.get(request, h)
      kit.logRefusal(request, {
        fieldErrors: { party: party.error },
        partyId: party.id,
        addressId: selectedId
      })
      return (
        await render(request, h, orgId, journey, party, {
          query,
          page: resultsPageToOpen(request, party, payload.page),
          selectedId: '',
          error: party.error,
          addAddressHref: issueAddAddressLink(request, h, journey, party)
        })
      ).code(HTTP_STATUS_BAD_REQUEST)
    }

    return commitSelection(request, h, party, chosen, {
      query,
      page: resultsPageToOpen(request, party, payload.page)
    })
  }
}

export const partyPickerController = ({
  page: addressesPage,
  parties,
  journeyType,
  fulfilmentIdForParty
}) => {
  const render = pickerRenderer(addressesPage)
  const issueAddAddressLink = addAddressLinkIssuer({
    journeyType,
    fulfilmentIdForParty
  })
  const get = getHandler({ render, issueAddAddressLink })
  const post = postHandler({ render, issueAddAddressLink, addressesPage })

  const routes = parties.flatMap((party) => [
    {
      method: 'GET',
      path: pageRoutePath(party.slug),
      options: pageRouteOptions(addressesPage),
      handler: get(party)
    },
    {
      method: 'POST',
      path: pageRoutePath(party.slug),
      options: pageRouteOptions(addressesPage),
      handler: post(party)
    }
  ])

  return { routes }
}
