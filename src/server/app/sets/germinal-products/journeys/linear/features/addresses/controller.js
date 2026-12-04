import { pagePath } from '../../../../../../shared/paths.js'
import * as state from '../../../../../../engine/index.js'
import { HTTP_STATUS_INTERNAL_SERVER_ERROR } from '../../../../../../lib/http-status.js'
import * as kit from '../../../../../../shared/kit.js'
import { copyFor } from '../../../../../../shared/copy.js'
import { partiesFromStoredAnswers } from '../../../../../../shared/party-addresses/frozen-parties.js'
import { isPartyHeld } from '../../../../../../shared/party-addresses/party-held.js'
import { copyOfStoredParty } from '../../../../../../shared/party-addresses/party-inline.js'
import { takeAddedAddressBanner } from '../../../../../../shared/party-addresses/ins-handshake.js'
import { TEMPLATES } from '../../config.js'
import { partySectionBuilder } from './page-sections.js'
import {
  isRemoveAction,
  isSameAsAction,
  removeTargetIdOf,
  sameAsTargetIdOf,
  sourcePartyIdFor
} from './page-actions.js'
import { addressesPage as page } from './page.js'
import { PARTIES } from './parties.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

export const SAME_AS_REFUSAL = Object.freeze({
  pairNotOffered: 'same-as-pair-not-offered',
  sourceEmpty: 'same-as-source-empty',
  targetAlreadyHeld: 'same-as-target-already-held'
})

export const REMOVE_REFUSAL = Object.freeze({
  partyNotOffered: 'remove-party-not-offered',
  partyEmpty: 'remove-party-empty'
})

const view = `${TEMPLATES}/features/addresses/template`

const copy = copyFor({ en, cy }).page

const clearedPartyAnswer = (partyId) =>
  Object.fromEntries([[partyId, undefined]])

const renderAddresses = async (
  request,
  h,
  { recoverableError = false, successBanner = null } = {}
) => {
  const { journey, answers } = await state.get(request, h)
  const journeyId = journey.journeyId
  const heldParties = await partiesFromStoredAnswers(PARTIES, answers)
  return h.view(view, {
    ...kit.base(copy.title, {
      backLink: kit.trailBackLink(request),
      journey,
      page,
      recoverableError,
      successBanner
    }),
    copy,
    sections: PARTIES.map(
      partySectionBuilder({
        request,
        journeyId,
        heldParties,
        copy,
        pageSlug: page.slug
      })
    )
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

const postRemove = async (request, h, targetPartyId) => {
  if (!PARTIES.some(({ id }) => id === targetPartyId)) {
    return refuse(request, h, {
      targetPartyId,
      reason: REMOVE_REFUSAL.partyNotOffered
    })
  }

  const { answers } = await state.get(request, h)
  if (!isPartyHeld(answers[targetPartyId])) {
    return refuse(request, h, {
      targetPartyId,
      reason: REMOVE_REFUSAL.partyEmpty
    })
  }

  return commitPartyAnswer(request, h, clearedPartyAnswer(targetPartyId), {
    targetPartyId
  })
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
    return postRemove(request, h, removeTargetIdOf(action))
  }
  const { scope } = await state.get(request, h)
  return h.redirect(kit.nextTarget(request, page, scope))
}

export const meta = { ...page, collects: PARTIES.map(({ id }) => id) }

export const routes = kit.pageRoutes(page, { get, post })
