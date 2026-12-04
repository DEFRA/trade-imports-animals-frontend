// MACHINE-DRAFT Welsh — not reviewed by a translator. Do not ship user-facing without Welsh Language Standards sign-off.
import { copy as sharedCopy } from '../../../../../../../../shared/copy.cy.js'

export const copy = {
  caption: 'Cyfeiriadau',
  search: {
    label: 'Chwilio',
    hint: 'Enw, cyfeiriad neu wlad',
    button: 'Chwilio'
  },
  errorPrefix: 'Gwall:',
  noMatches: 'Nid oes unrhyw gyfeiriadau’n cyfateb i’ch chwiliad.',
  selectedAddress: (name) => `Cyfeiriad a ddewiswyd: ${name}`,
  resultsHeading: 'Dewiswch gyfeiriad',
  resultsCount: (shown, total) =>
    `Yn dangos ${shown} allan o ${total} canlyniad`,
  pagination: {
    previous: 'Blaenorol',
    next: 'Nesaf'
  },
  table: {
    selectHidden: 'Dewis',
    name: 'Enw',
    address: 'Cyfeiriad',
    country: 'Gwlad',
    actionsHidden: 'Camau gweithredu'
  },
  selectRowPrefix: 'Dewis',
  view: 'Gweld',
  addNewAddress: sharedCopy.addressHandshake.addNewAddress,
  handshakeErrors: sharedCopy.addressHandshake.errors
}
