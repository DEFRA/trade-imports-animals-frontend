import { copyFor } from '../../../../../../../../shared/copy.js'
import {
  changeAction,
  editableActions
} from '../../../../../../../../shared/review-page/rows/change-link.js'
import { partyRow } from '../../../../../../../../shared/review-page/rows/party-row.js'
import { addressesPage } from '../../../addresses/page.js'
import { PARTIES } from '../../../addresses/parties.js'
import { copy as en } from '../../copy/copy.en.js'
import { copy as cy } from '../../copy/copy.cy.js'

const copy = copyFor({ en, cy })

export const consignmentAddressesCard = ({
  journeyId,
  changeLinkTrail,
  parties,
  readOnly
}) => ({
  id: 'consignmentAddresses',
  title: copy.cards.consignmentAddresses,
  ...editableActions({
    readOnly,
    actions: changeAction(
      { journeyId, changeLinkTrail },
      addressesPage.slug,
      copy.hidden.cards.consignmentAddresses
    )
  }),
  rows: PARTIES.map((party) => partyRow(party.title, parties[party.id]))
})
