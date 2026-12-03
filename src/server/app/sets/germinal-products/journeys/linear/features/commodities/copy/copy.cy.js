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
  },
  selectedCommodities: {
    caption: 'Nwyddau a ddewiswyd',
    commodityCode: 'Cod nwyddau',
    species: 'Rhywogaeth',
    quantity: 'Nifer (unedau/darnau)',
    actionsHidden: 'Camau gweithredu'
  },
  consignmentDetails: {
    title: 'Manylion y nwyddau',
    addAnother: 'Ychwanegu nwydd arall',
    table: {
      remove: 'Tynnu'
    },
    quantity: {
      label: 'Nifer (unedau/darnau)'
    },
    packages: {
      label: 'Nifer y pecynnau'
    },
    totalGrossWeight: {
      label: 'Cyfanswm pwysau gros',
      suffix: 'kg'
    },
    temperature: {
      legend: 'Tymheredd',
      hint: 'Sut y bydd y cynhyrchion yn cael eu storio.',
      options: {
        ambient: 'Amgylchynol',
        chilled: 'Wedi’i oeri',
        frozen: 'Wedi’i rewi'
      }
    },
    errors: {
      quantityRequired: 'Rhowch y nifer',
      quantityWholeNumber: 'Rhowch rif cyfan sy’n fwy na 0',
      quantityAboveMax: 'Rhaid i’r nifer fod yn 1,000 neu lai',
      packagesWholeNumber:
        'Rhaid i nifer y pecynnau fod yn rif cyfan sy’n fwy na 0',
      packagesAboveMax: 'Rhaid i nifer y pecynnau fod yn 2,147,483,647 neu lai',
      totalGrossWeightInvalid: 'Rhowch rif sy’n fwy na 0',
      totalGrossWeightAboveMax:
        'Rhaid i gyfanswm y pwysau gros fod yn 1,000kg neu lai',
      totalGrossWeightDecimalPlaces:
        'Rhaid i gyfanswm y pwysau gros fod â 2 le degol neu lai'
    }
  },
  identification: {
    title: 'Manylion adnabod',
    inset:
      'Rhaid i chi ychwanegu’r holl fanylion adnabod cyn i’r llwyth gyrraedd y porthladd mynediad.',
    addAnother: 'Ychwanegu nwydd arall',
    changeAnimalCount: 'Newid nifer yr anifeiliaid',
    summary: {
      change: 'Newid'
    },
    formHeading: (species) => `Rhowch fanylion ar gyfer ${species}`,
    donorNameOrId: {
      label: 'Enw/ID y rhoddwr'
    },
    collectionDate: {
      label: 'Dyddiad casglu'
    },
    productionDate: {
      label: 'Dyddiad cynhyrchu'
    },
    identificationMark: {
      label: 'Rhif/marc adnabod'
    },
    dateHint: 'Er enghraifft, 27/03/2026',
    errors: {
      donorNameOrIdMaxLength: 'Rhaid i enw/ID y rhoddwr fod yn 58 nod neu lai',
      identificationMarkMaxLength:
        'Rhaid i rif/marc adnabod fod yn 58 nod neu lai',
      collectionDateFormat: 'Rhowch ddyddiad casglu yn y fformat DD/MM/BBBB',
      productionDateFormat: 'Rhowch ddyddiad cynhyrchu yn y fformat DD/MM/BBBB',
      collectionDateInvalid: 'Rhaid i’r dyddiad casglu fod yn ddyddiad go iawn',
      productionDateInvalid:
        'Rhaid i’r dyddiad cynhyrchu fod yn ddyddiad go iawn'
    }
  }
}
