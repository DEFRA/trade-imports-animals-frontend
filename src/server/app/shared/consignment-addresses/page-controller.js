import { pagePath } from '../paths.js'
import * as state from '../../engine/index.js'
import { HTTP_STATUS_INTERNAL_SERVER_ERROR } from '../../lib/http-status.js'
import * as kit from '../kit.js'
import { partiesFromStoredAnswers } from './frozen-parties.js'
import { isPartyHeld } from './party-held.js'
import { copyOfStoredParty } from './party-inline.js'
import { partySectionBuilder } from './page-sections.js'
import {
  isRemoveAction,
  isSameAsAction,
  removeTargetIdOf,
  sameAsTargetIdOf,
  sourcePartyIdFor
} from './page-actions.js'
import { takeAddedAddressBanner } from './ins-handshake.js'

export const SAME_AS_REFUSAL = Object.freeze({
  pairNotOffered: 'same-as-pair-not-offered',
  sourceEmpty: 'same-as-source-empty',
  targetAlreadyHeld: 'same-as-target-already-held'
})

export const REMOVE_REFUSAL = Object.freeze({
  partyNotOffered: 'remove-party-not-offered',
  partyEmpty: 'remove-party-empty',
  removeNotOffered: 'remove-not-offered'
})

const noExtraSections = async () => []

const clearedPartyAnswer = (partyId) =>
  Object.fromEntries([[partyId, undefined]])

const addressesRenderer = ({
  page,
  copy,
  parties,
  extraSections,
  offersRemove
}) => {
  const view = 'shared/consignment-addresses/template'

  return async (
    request,
    h,
    { recoverableError = false, successBanner = null } = {}
  ) => {
    const { journey, answers, scope, evaluation } = await state.get(request, h)
    const journeyId = journey.journeyId
    const heldParties = await partiesFromStoredAnswers(parties, answers)
    const partySections = parties.map(
      partySectionBuilder({
        request,
        journeyId,
        heldParties,
        copy,
        offersRemove,
        pageSlug: page.slug
      })
    )
    const followingSections = await extraSections({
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
}

const sameAsHandler =
  ({ refuse, commitPartyAnswer }) =>
  async (request, h, targetPartyId) => {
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

const removeHandler =
  ({ parties, refuse, commitPartyAnswer }) =>
  async (request, h, targetPartyId) => {
    if (!parties.some(({ id }) => id === targetPartyId)) {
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

const postHandler = ({ page, parties, offersRemove, renderAddresses }) => {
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

  const postSameAs = sameAsHandler({ refuse, commitPartyAnswer })
  const postRemove = removeHandler({ parties, refuse, commitPartyAnswer })

  return async (request, h) => {
    const action = String(request.payload?.action ?? '')
    if (isSameAsAction(action)) {
      return postSameAs(request, h, sameAsTargetIdOf(action))
    }
    if (isRemoveAction(action)) {
      const targetPartyId = removeTargetIdOf(action)
      return offersRemove
        ? postRemove(request, h, targetPartyId)
        : refuse(request, h, {
            targetPartyId,
            reason: REMOVE_REFUSAL.removeNotOffered
          })
    }
    const { scope } = await state.get(request, h)
    return h.redirect(kit.nextTarget(request, page, scope))
  }
}

export const consignmentAddressesPageController = ({
  page,
  copy,
  parties,
  extraSections = noExtraSections,
  offersRemove = false
}) => {
  const meta = { ...page, collects: parties.map(({ id }) => id) }
  const renderAddresses = addressesRenderer({
    page,
    copy,
    parties,
    extraSections,
    offersRemove
  })

  const get = (request, h) =>
    renderAddresses(request, h, {
      successBanner: takeAddedAddressBanner(request, h)
    })
  const post = postHandler({ page, parties, offersRemove, renderAddresses })

  return { meta, routes: kit.pageRoutes(page, { get, post }) }
}
