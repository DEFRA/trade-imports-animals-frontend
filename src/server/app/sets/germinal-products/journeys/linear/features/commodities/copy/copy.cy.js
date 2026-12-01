// MACHINE-DRAFT Welsh — not reviewed by a translator. Do not ship user-facing without Welsh Language Standards sign-off.

import { welshResultsAvailable } from '../../../../../../../../../client/common/helpers/welsh-results-available.js'

export const copy = {
  search: {
    title: 'Beth ydych chi’n ei fewnforio?',
    inset:
      'Rhaid i chi gyflwyno hysbysiad ar wahân ar gyfer pob tystysgrif iechyd unigol. Rhaid i chi hefyd gyflwyno hysbysiad ar gyfer nwyddau nad oes angen tystysgrif iechyd arnynt.',
    searchLabel: 'Chwilio am nwydd',
    searchHint:
      'Gallwch chwilio am semen, ofa neu embryonau, neu yn ôl enw cyffredin (er enghraifft, gwartheg), enw Lladin (Bos taurus) neu god nwyddau (05119985).',
    searchButton: 'Chwilio',
    noResults: 'Ni chanfuwyd unrhyw ganlyniadau',
    resultsAvailable: welshResultsAvailable,
    selected: {
      heading: (count) => `${count} wedi’u dewis`,
      clearAll: 'Clirio’r cyfan',
      remove: (species, commodity) => `Tynnu ${species} o ${commodity}`
    },
    addSelection: 'Ychwanegu’r dewis',
    help: {
      summary: 'Help gyda chodau nwyddau',
      reference:
        'Mae codau nwyddau yn rhifau cyfeirio a gydnabyddir yn rhyngwladol.',
      describes:
        'Mae cod nwyddau yn disgrifio cynnyrch penodol wrth fewnforio neu allforio nwyddau.',
      lookupPrefix: 'Gallwch chwilio am godau nwyddau gan ddefnyddio’r',
      lookupLink: 'teclyn Tariff Masnach',
      lookupNewTab: '(yn agor mewn tab newydd)',
      lookupHref: 'https://www.gov.uk/trade-tariff'
    },
    errors: {
      selectCommodity: 'Dewiswch nwydd'
    }
  }
}
