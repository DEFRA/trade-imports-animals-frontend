import { copyFor } from '../../../../../../shared/copy.js'
import { buildPartyFulfilments } from '../../../../../../shared/consignment-addresses/party-fulfilments.js'
import { buildPartyTable } from '../../../../../../shared/consignment-addresses/party-table.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'
import { evaluationBindings } from './evaluation.js'

const partyTable = buildPartyTable(copyFor({ en, cy }).parties)

export const PARTIES = partyTable.parties

export const partyOf = partyTable.partyOf

export const { partyForFulfilmentId, fulfilmentIdForParty } =
  buildPartyFulfilments(evaluationBindings, partyOf)
