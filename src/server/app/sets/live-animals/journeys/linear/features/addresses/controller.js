import { pagePath } from '../../../../../../shared/paths.js'
import * as state from '../../../../../../engine/index.js'
import { HTTP_STATUS_INTERNAL_SERVER_ERROR } from '../../../../../../lib/http-status.js'
import * as kit from '../../../../../../shared/kit.js'
import { copyFor } from '../../../../../../shared/copy.js'
import { partiesFromStoredAnswers } from '../../../../../../shared/party-addresses/frozen-parties.js'
import { isPartyHeld } from '../../../../../../shared/party-addresses/party-held.js'
import { copyOfStoredParty } from '../../../../../../shared/party-addresses/party-inline.js'
import { insetAddressLines } from '../../../../../../shared/party-addresses/address-lines.js'
import { takeAddedAddressBanner } from '../../../../../../shared/party-addresses/ins-handshake.js'
import { TEMPLATES } from '../../config.js'
import { addressesSection, partySectionBuilder } from './page-sections.js'
import {
  isRemoveAction,
  isSameAsAction,
  removeTargetIdOf,
  sameAsTargetIdOf,
  sourcePartyIdFor
} from './page-actions.js'
import { addressesPage as page } from './page.js'
import { cphNumberPage } from '../cph-number/page.js'
import { displayedCphNumber } from '../cph-number/shape.js'
import { permanentAddressPage } from '../permanent-address/page.js'
import {
  anyLineNeedsPermanentAddress,
  everyAddressableAnimalHasPermanentAddress,
  PLACE_OF_DESTINATION
} from '../permanent-address/cards.js'
import { permanentAddressesFromStoredAnswers } from '../permanent-address/saved-addresses.js'
import { PARTIES } from './parties.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

export const SAME_AS_REFUSAL = Object.freeze({
  pairNotOffered: 'same-as-pair-not-offered',
  sourceEmpty: 'same-as-source-empty',
  targetAlreadyHeld: 'same-as-target-already-held'
})

export const REMOVE_REFUSAL = Object.freeze({
  removeNotOffered: 'remove-not-offered'
})

const view = `${TEMPLATES}/features/addresses/template`

const copy = copyFor({ en, cy }).page

const cphSection = (request, journeyId, answers) => {
  const href = kit.carryTrail(request, pagePath(journeyId, cphNumberPage.slug))
  const cphNumber = answers.countyParishHoldingCph
  return addressesSection({
    id: 'cph',
    title: copy.cph.title,
    hint: copy.cph.hint,
    add: { href, text: copy.cph.add },
    chosen: cphNumber && {
      lines: [displayedCphNumber(cphNumber)],
      changeHref: href
    }
  })
}

const oneAddressCoversEveryAddressableAnimal = (permanentAddresses) =>
  permanentAddresses.length === 1 ||
  permanentAddresses.every(
    ({ permanentAddressOrigin }) =>
      permanentAddressOrigin === PLACE_OF_DESTINATION
  )

const oneAddressChosen = (permanentAddress, href) => ({
  name: permanentAddress.name,
  lines: insetAddressLines(permanentAddress),
  changeHref: href
})

const countOfAnimalsChosen = (count, href) => ({
  lines: [copy.permanentAddress.addedForAnimals(count)],
  changeHref: href
})

const permanentAddressSection = (
  request,
  journeyId,
  answers,
  evaluation,
  permanentAddresses
) => {
  if (!anyLineNeedsPermanentAddress(answers, evaluation)) {
    return null
  }
  const href = kit.carryTrail(
    request,
    kit.withReturnMarker(
      pagePath(journeyId, permanentAddressPage.slug),
      page.slug
    )
  )
  const everyAnimalAnswered =
    permanentAddresses.length > 0 &&
    everyAddressableAnimalHasPermanentAddress(answers, evaluation)
  return addressesSection({
    id: 'permanentAddress',
    title: copy.permanentAddress.title,
    hint: copy.permanentAddress.leadIn,
    bullets: copy.permanentAddress.bullets,
    add: { href, text: copy.permanentAddress.add },
    chosen:
      everyAnimalAnswered &&
      (oneAddressCoversEveryAddressableAnimal(permanentAddresses)
        ? oneAddressChosen(permanentAddresses[0].permanentAddress, href)
        : countOfAnimalsChosen(permanentAddresses.length, href))
  })
}

const cphAndPermanentAddressSections = async ({
  request,
  journeyId,
  answers,
  scope,
  evaluation
}) => {
  const permanentAddresses = await permanentAddressesFromStoredAnswers(
    answers,
    evaluation
  )
  return [
    ...(scope.has('countyParishHoldingCph')
      ? [cphSection(request, journeyId, answers)]
      : []),
    ...[
      permanentAddressSection(
        request,
        journeyId,
        answers,
        evaluation,
        permanentAddresses
      )
    ].filter(Boolean)
  ]
}

const renderAddresses = async (
  request,
  h,
  { recoverableError = false, successBanner = null } = {}
) => {
  const { journey, answers, scope, evaluation } = await state.get(request, h)
  const journeyId = journey.journeyId
  const heldParties = await partiesFromStoredAnswers(PARTIES, answers)
  const partySections = PARTIES.map(
    partySectionBuilder({
      request,
      journeyId,
      heldParties,
      copy,
      pageSlug: page.slug
    })
  )
  const followingSections = await cphAndPermanentAddressSections({
    request,
    journeyId,
    answers,
    scope,
    evaluation
  })
  return h.view(view, {
    ...kit.base(copy.title, {
      backLink: kit.trailBackLink(request),
      journey,
      page,
      recoverableError,
      successBanner
    }),
    copy,
    sections: [...partySections, ...followingSections]
  })
}

const addressesHref = (request) =>
  kit.carryTrail(request, pagePath(request.params.journeyId, page.slug))

const refuse = (request, h, details) => {
  kit.logRefusal(request, details)
  return h.redirect(addressesHref(request))
}

const commitPartyAnswer = async (request, h, partyAnswer, ids) => {
  const { failure } = await kit.recoverableSave(
    request,
    () => state.commit(request, h, partyAnswer),
    async () =>
      (await renderAddresses(request, h, { recoverableError: true })).code(
        HTTP_STATUS_INTERNAL_SERVER_ERROR
      ),
    ids
  )
  return failure ?? h.redirect(addressesHref(request))
}

const postSameAs = async (request, h, targetPartyId) => {
  const sourcePartyId = sourcePartyIdFor(targetPartyId)
  if (!sourcePartyId) {
    return refuse(request, h, {
      targetPartyId,
      reason: SAME_AS_REFUSAL.pairNotOffered
    })
  }

  const { answers } = await state.get(request, h)
  const sourceAnswer = answers[sourcePartyId]
  if (!isPartyHeld(sourceAnswer)) {
    return refuse(request, h, {
      targetPartyId,
      sourcePartyId,
      reason: SAME_AS_REFUSAL.sourceEmpty
    })
  }
  if (isPartyHeld(answers[targetPartyId])) {
    return refuse(request, h, {
      targetPartyId,
      sourcePartyId,
      reason: SAME_AS_REFUSAL.targetAlreadyHeld
    })
  }

  return commitPartyAnswer(
    request,
    h,
    { [targetPartyId]: copyOfStoredParty(sourceAnswer) },
    { targetPartyId, sourcePartyId }
  )
}

const get = (request, h) =>
  renderAddresses(request, h, {
    successBanner: takeAddedAddressBanner(request, h)
  })

const post = async (request, h) => {
  const action = String(request.payload?.action ?? '')
  if (isSameAsAction(action)) {
    return postSameAs(request, h, sameAsTargetIdOf(action))
  }
  if (isRemoveAction(action)) {
    return refuse(request, h, {
      targetPartyId: removeTargetIdOf(action),
      reason: REMOVE_REFUSAL.removeNotOffered
    })
  }
  const { scope } = await state.get(request, h)
  return h.redirect(kit.nextTarget(request, page, scope))
}

export const meta = { ...page, collects: PARTIES.map(({ id }) => id) }

export const routes = kit.pageRoutes(page, { get, post })
