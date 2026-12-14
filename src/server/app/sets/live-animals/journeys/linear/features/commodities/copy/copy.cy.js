// MACHINE-DRAFT Welsh — not reviewed by a translator. Do not ship user-facing without Welsh Language Standards sign-off.

import { welshResultsAvailable } from '../../../../../../../../../client/common/helpers/welsh-results-available.js'
import { copy as sharedCopy } from '../../../../../../../shared/copy.cy.js'
import { withThousandsSeparators } from './thousands-separators.js'

const ACTIONS_HIDDEN = 'Camau gweithredu'

export const copy = {
  search: {
    title: 'Beth ydych chi’n ei fewnforio?',
    inset:
      'Rhaid i chi gyflwyno hysbysiad ar wahân ar gyfer pob ITAHC unigol. Rhaid i chi hefyd gyflwyno hysbysiad ar gyfer nwyddau nad oes angen ITAHC arnynt.',
    searchLabel: 'Chwilio am nwydd',
    searchHint:
      'Gallwch chwilio yn ôl enw cyffredin (er enghraifft, gwartheg), cod nwyddau (0102), neu enw Lladin (Bos taurus).',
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
    numberOfAnimals: 'Nifer yr anifeiliaid',
    actionsHidden: ACTIONS_HIDDEN
  },
  consignmentDetails: {
    title: 'Manylion y nwyddau',
    addAnother: 'Ychwanegu nwydd arall',
    table: {
      remove: 'Tynnu'
    },
    animals: {
      label: 'Nifer yr anifeiliaid'
    },
    packages: {
      label: 'Nifer y pecynnau (pan fo angen)',
      hint: 'Fel cratiau, bagiau neu flychau'
    },
    errors: {
      animalsRequired: 'Rhowch nifer yr anifeiliaid',
      animalsWholeNumber: 'Rhowch rif cyfan sy’n fwy na 0',
      animalsAboveMax: (max) =>
        `Rhaid i nifer yr anifeiliaid fod yn ${withThousandsSeparators(max)} neu lai`,
      packagesWholeNumber: 'Rhaid i nifer y pecynnau fod yn rif cyfan, fel 5',
      packagesAboveMax: (max) =>
        `Rhaid i nifer y pecynnau fod yn ${withThousandsSeparators(max)} neu lai`,
      countDrop: (records, species, entered) =>
        `Mae gennych ${records} cofnod dynodwr ar gyfer ${species} ond fe wnaethoch nodi ${entered} anifail. Tynnwch gofnodion dynodwr neu cadwch y cyfrif uwch.`
    }
  },
  identification: {
    title: 'Manylion adnabod',
    inset:
      'Rhaid i chi ychwanegu holl fanylion adnabod yr anifeiliaid cyn i’r llwyth gyrraedd y porthladd mynediad.',
    addAnotherCommodity: 'Ychwanegu nwydd arall',
    changeAnimalCount: 'Newid nifer yr anifeiliaid',
    summary: {
      change: 'Newid'
    },
    identifierLabels: {
      animalIdentifierMicrochip: 'Microsglodyn neu drawsatebydd',
      animalIdentifierPassport: 'Pasbort',
      animalIdentifierTattoo: 'Tatŵ',
      animalIdentifierEarTag: 'Tag clust',
      animalIdentifierIdentificationNumber: 'Rhif adnabod',
      animalIdentifierFlockId: 'ID y diadell',
      animalIdentifierLegRing: 'Modrwy neu fand coes',
      animalIdentifierMarkClip: 'Marc neu glip',
      animalIdentifierUniqueCode: 'Cod unigryw',
      animalIdentifierClassification: 'Dosbarthiad',
      animalIdentifierHatchingDate: 'Dyddiad deor',
      animalIdentifierCollectionDate: 'Dyddiad casglu',
      animalIdentifierProductionDate: 'Dyddiad cynhyrchu',
      horseName: 'Enw’r ceffyl',
      birdBreed: 'Brid yr aderyn',
      eggMark: 'Marc yr wy',
      identificationMark: 'Marc adnabod',
      batchNumber: 'Rhif y swp',
      identificationDetails: 'Manylion adnabod',
      description: 'Disgrifiad'
    },
    classifications: {
      BROILERS: 'Brwyliaid',
      CLASS_A: 'Dosbarth A',
      CLASS_B: 'Dosbarth B',
      CROSS_BREED: 'Croesfrid',
      FARMED_STOCK_FERTILIZED_EGGS:
        'Wyau wedi’u ffrwythloni o stoc wedi’i ffermio',
      FARMED_STOCK_UNFERTILIZED_EGGS:
        'Wyau heb eu ffrwythloni o stoc wedi’i ffermio',
      FARMED_STOCKS: 'Stoc wedi’i ffermio',
      FARMED_STOCKS_GAMETES: 'Gametau stoc wedi’i ffermio',
      FERTILIZED_EGGS: 'Wyau wedi’u ffrwythloni',
      GAMETES: 'Gametau',
      GRANDPARENT: 'Nain a thaid',
      LAYING_PULLETS: 'Ieir dodwy ifanc',
      OTHERS: 'Eraill',
      PARENTS: 'Rhieni',
      PURE_BREED: 'Brid pur',
      PURE_LINE: 'Llinach bur',
      UNFERTILIZED_EGGS: 'Wyau heb eu ffrwythloni',
      WILD_STOCKS: 'Stoc gwyllt',
      WILD_STOCKS_GAMETE: 'Gamet stoc gwyllt'
    },
    classificationSelectText: 'Dewiswch ddosbarthiad',
    dateHint: sharedCopy.dateExample,
    table: {
      animalColumn: 'Anifail',
      actionsHidden: ACTIONS_HIDDEN
    },
    counter: (species, next, cap) =>
      `Rhowch fanylion ar gyfer ${species} ${next} o ${cap}`,
    overCount: (cap, species, entered, overBy) =>
      `Mae’r llinell nwyddau hon yn rhestru ${cap} anifail ${species} ond rydych wedi nodi manylion ar gyfer ${entered}. Tynnwch ${overBy} i barhau.`,
    animalRow: (number) => `Anifail ${number}`,
    animalRowNamed: (species, number) => `${species} ${number}`,
    removeRow: 'Tynnu',
    removeRowAria: (number) => `anifail ${number}`,
    saveAndAddAnother: 'Cadw ac ychwanegu un arall',
    saveAndFinish: 'Cadw a gorffen',
    errors: {
      identifierMax: {
        animalIdentifierMicrochip:
          'Rhaid i’r microsglodyn neu’r trawsatebydd fod yn 58 nod neu lai',
        animalIdentifierPassport: 'Rhaid i’r pasbort fod yn 58 nod neu lai',
        animalIdentifierTattoo: 'Rhaid i’r tatŵ fod yn 58 nod neu lai',
        animalIdentifierEarTag: 'Rhaid i’r tag clust fod yn 58 nod neu lai',
        animalIdentifierIdentificationNumber:
          'Rhaid i’r rhif adnabod fod yn 58 nod neu lai',
        animalIdentifierFlockId: 'Rhaid i ID y diadell fod yn 58 nod neu lai',
        animalIdentifierLegRing:
          'Rhaid i’r fodrwy neu’r band coes fod yn 58 nod neu lai',
        animalIdentifierMarkClip:
          'Rhaid i’r marc neu’r clip fod yn 58 nod neu lai',
        animalIdentifierUniqueCode:
          'Rhaid i’r cod unigryw fod yn 58 nod neu lai',
        horseName: 'Rhaid i enw’r ceffyl fod yn 58 nod neu lai',
        birdBreed: 'Rhaid i frid yr aderyn fod yn 58 nod neu lai',
        eggMark: 'Rhaid i farc yr wy fod yn 58 nod neu lai',
        identificationMark: 'Rhaid i’r marc adnabod fod yn 58 nod neu lai',
        batchNumber: 'Rhaid i rif y swp fod yn 58 nod neu lai',
        identificationDetails:
          'Rhaid i’r manylion adnabod fod yn 58 nod neu lai',
        description: 'Rhaid i’r disgrifiad fod yn 58 nod neu lai'
      },
      classificationNotAChoice: 'Dewiswch ddosbarthiad o’r rhestr',
      dateInvalid: {
        animalIdentifierHatchingDate: 'Rhowch ddyddiad deor go iawn',
        animalIdentifierCollectionDate: 'Rhowch ddyddiad casglu go iawn',
        animalIdentifierProductionDate: 'Rhowch ddyddiad cynhyrchu go iawn'
      },
      atLeastOneIdentifier: 'Rhowch o leiaf un dynodwr ar gyfer yr anifail hwn',
      capReached: (cap) =>
        `Rydych eisoes wedi nodi manylion ar gyfer pob un o’r ${cap} anifail — tynnwch gofnod cyn ychwanegu un arall`
    }
  }
}
