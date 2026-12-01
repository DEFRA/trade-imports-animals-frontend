import { pagePath } from '../paths.js'
import * as kit from '../kit.js'
import { linkActionButton } from '../../../common/components/link-action-button.js'
import { partyEditHref } from './party-edit/edit-href.js'
import { insetAddressLines } from './party-picker/view-model/address-lines.js'
import {
  removeActionFor,
  sameAsActionFor,
  sourcePartyIdFor
} from './page-actions.js'

export const addressesSection = ({
  id,
  title,
  hint,
  bullets,
  add,
  chosen,
  sameAs
}) => ({
  id,
  title,
  hint,
  bullets,
  hiddenSuffix: title.toLowerCase(),
  ...(chosen ? { chosen } : { addLink: add, ...(sameAs && { sameAs }) })
})

const sameAsControl = (copy, party, heldParties, hiddenSuffix) => {
  const sourcePartyId = sourcePartyIdFor(party.id)
  const sourceParty = sourcePartyId && heldParties[sourcePartyId]
  if (!sourceParty) {
    return undefined
  }
  const sameAs = {
    label: copy.sameAs[sourcePartyId],
    value: sameAsActionFor(party.id)
  }
  return {
    ...sameAs,
    buttonHtml: linkActionButton({
      action: sameAs.value,
      text: sameAs.label,
      hiddenText: hiddenSuffix,
      classes: 'govuk-!-margin-right-3'
    })
  }
}

const removeControl = (copy, party, hiddenSuffix) => {
  const removeAction = removeActionFor(party.id)
  return {
    removeAction,
    removeButtonHtml: linkActionButton({
      action: removeAction,
      text: copy.remove,
      hiddenText: hiddenSuffix,
      classes: 'govuk-!-margin-left-3'
    })
  }
}

export const partySectionBuilder =
  ({ request, journeyId, heldParties, copy, offersRemove, pageSlug }) =>
  (party) => {
    const held = heldParties[party.id]
    const href = kit.carryTrail(request, pagePath(journeyId, party.slug))
    const hiddenSuffix = party.title.toLowerCase()
    return addressesSection({
      id: party.id,
      title: party.title,
      hint: party.hint,
      add: { href, text: party.add },
      chosen: held && {
        name: held.name,
        lines: insetAddressLines(held),
        changeHref: href,
        editDetailsHref: partyEditHref(
          journeyId,
          party,
          pageSlug,
          kit.requestTrail(request)
        ),
        ...(offersRemove && removeControl(copy, party, hiddenSuffix))
      },
      sameAs: sameAsControl(copy, party, heldParties, hiddenSuffix)
    })
  }
