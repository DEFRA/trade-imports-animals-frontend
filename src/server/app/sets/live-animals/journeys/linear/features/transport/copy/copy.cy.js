import { copy as journeyCopy } from '../../journey-copy/copy/copy.cy.js'

const SELECT_A_COUNTRY = 'Dewiswch wlad'
const PHONE_FORMAT_ERROR =
  'Rhowch rif ffôn, fel 01632 960 001, 07700 900 982 neu +44 808 157 0192'

// MACHINE-DRAFT Welsh — not reviewed by a translator. Do not ship user-facing without Welsh Language Standards sign-off.
export const copy = {
  portOfEntry: {
    title: 'Manylion cyrraedd',
    arrivalDate: {
      label: 'Dyddiad cyrraedd y porthladd mynediad',
      hint: `Y dyddiad cyrraedd disgwyliedig yn y porthladd mynediad. ${journeyCopy.dateExample}`
    },
    port: {
      label: 'Porthladd mynediad',
      hint: 'Dewiswch ble bydd y cludwr yn dod i mewn gyda’r llwyth. Dechreuwch deipio i chwilio yn ôl enw neu god y porthladd neu’r maes awyr.',
      selectText: 'Dewiswch borthladd',
      searchPlaceholder: 'Dewiswch borthladd',
      noResults: 'Dim porthladdoedd wedi’u darganfod'
    },
    means: {
      label: 'Cyfrwng cludo i’r porthladd mynediad',
      selectText: 'Dewiswch un',
      options: {
        AIRPLANE: 'Awyr',
        RAILWAY: 'Rheilffordd',
        ROAD_VEHICLE: 'Ffordd',
        VESSEL: 'Môr'
      }
    },
    identification: {
      label: 'Adnabod y cludiant',
      hint: {
        lead: 'Rhowch un o’r canlynol:',
        items: [
          'rhif hediad',
          'rhif trên',
          'rhif cofrestru cerbyd ffordd',
          'enw llong (ar gyfer fferïau, rhif cofrestru’r cerbyd ffordd hefyd)'
        ]
      }
    },
    documentReference: {
      label: 'Cyfeirnod dogfen cludo',
      hint: 'Rhowch y cyfeirnod ar y bil llwytho awyr, y bil llwytho, y bil llwytho môr, y nodyn llwyth ffordd (CMR) neu ddogfen gludo arall.'
    },
    errors: {
      arrivalDateInvalid: 'Rhowch ddyddiad cyrraedd go iawn',
      arrivalDateOutOfRange: (earliest, latest) =>
        `Rhaid i ddyddiad cyrraedd y porthladd mynediad fod rhwng ${earliest} a ${latest}`,
      meansOfTransportRequired: 'Dewiswch gyfrwng cludo i’r porthladd mynediad',
      portNoLongerAvailable:
        "Nid yw'r porthladd mynediad a arbedwyd ar gael mwyach. Dewiswch borthladd o’r rhestr.",
      arrivalDateNoLongerInWindow:
        "Nid yw'r dyddiad cyrraedd a arbedwyd yn ddyddiad y gallwch ei ddewis mwyach. Rhowch ddyddiad cyrraedd newydd.",
      identificationMaxLength:
        'Rhaid i adnabod y cludiant fod yn 58 nod neu lai',
      documentReferenceMaxLength:
        'Rhaid i gyfeirnod y ddogfen gludo fod yn 58 nod neu lai'
    }
  },
  transitCountries: {
    pageTitle: 'Gwledydd tramwy',
    title: 'Drwy ba wledydd y bydd y llwyth yn teithio?',
    betweenCountries:
      'Gwledydd y bydd y llwyth yn teithio drwyddynt yw’r gwledydd rhwng y wlad tarddiad a’r wlad gyrchfan.',
    excludesUk: 'Nid yw hyn yn cynnwys y Deyrnas Unedig.',
    country: {
      label: 'Rhowch wlad',
      hint: 'Rhowch bob gwlad y bydd y llwyth yn teithio drwyddi',
      selectText: SELECT_A_COUNTRY,
      searchPlaceholder: 'Chwiliwch am wlad',
      noResults: 'Dim gwledydd wedi’u darganfod'
    },
    add: 'Ychwanegu gwlad',
    table: {
      caption: 'Gwledydd rydych wedi’u hychwanegu',
      country: 'Gwlad',
      actionsHidden: 'Camau gweithredu'
    },
    remove: 'Tynnu',
    removeHidden: (country) => country,
    added: (country) => `${country} wedi’i ychwanegu.`,
    removed: (country) => `${country} wedi’i dynnu.`,
    limitReached: (max) =>
      `Uchafswm o ${max} gwlad wedi’i gyrraedd. Tynnwch wlad i ychwanegu un arall.`,
    errors: {
      fromList: 'Dewiswch wledydd o’r rhestr',
      maxCountries: (max) => `Dewiswch hyd at ${max} gwlad`,
      chooseCountry: 'Rhowch wlad i’w hychwanegu',
      alreadyAdded: (country) => `Rydych eisoes wedi ychwanegu ${country}`,
      someNoLongerAvailable:
        "Nid yw rhai o'r gwledydd tramwy a arbedwyd ar gael mwyach. Adolygwch y rhestr cyn parhau."
    }
  },
  transporters: {
    title: 'Manylion y cludwr',
    intro: 'Dyma’r person neu’r cwmni sy’n gyfrifol am gludo’r llwyth.',
    resultsHeading: 'Dewiswch gludwr',
    selectedInList: (name) => `Cludwr a ddewiswyd: ${name}`,
    selected: {
      heading: 'Cludwr a ddewiswyd',
      approvalNumber: (approvalNumber) => `Rhif cymeradwyo: ${approvalNumber}`,
      change: 'Newid',
      remove: 'Dileu',
      hiddenSuffix: 'cludwr'
    },
    guidance: {
      authorisationLead:
        'Rhaid i’ch cludwr feddu ar awdurdodiad cludo dilys, a roddwyd gan DAERA neu APHA yn y DU os ydynt yn:',
      authorisationConditions: [
        'cludo unrhyw anifeiliaid fertebrat byw i mewn i, i, o neu drwy Brydain Fawr (GB)',
        'teithio ar deithiau dros 65 km',
        'cludo fel rhan o weithgaredd economaidd (masnachol)'
      ],
      linkText:
        'Darganfyddwch sut i gludo anifeiliaid mewn cysylltiad â gweithgaredd economaidd (yn agor mewn tab newydd)',
      linkHref:
        'https://www.gov.uk/guidance/animal-welfare-in-transport#transporting-animals-in-connection-with-an-economic-activity',
      daeraValid:
        'Mae dogfennau a roddwyd gan DAERA yn ddilys i’w defnyddio yn GB.',
      euNotValid:
        'Nid yw dogfennau a roddwyd mewn unrhyw aelod-wladwriaeth yr UE yn ddilys i’w defnyddio yn GB.'
    },
    types: {
      Commercial: 'Masnachol',
      Private: 'Preifat'
    },
    statuses: {
      Approved: 'Cymeradwywyd',
      New: 'Newydd'
    },
    table: {
      selectHidden: 'Dewis',
      name: 'Enw',
      address: 'Cyfeiriad',
      approvalNumber: 'Rhif cymeradwyo',
      type: 'Math',
      status: 'Statws',
      actionHidden: 'Gweithred'
    },
    selectRowPrefix: 'Dewis',
    viewDetails: 'Gweld manylion',
    search: {
      label: 'Chwilio',
      hint: 'Enw, cyfeiriad neu rif cymeradwyo',
      button: 'Chwilio'
    },
    noMatches: 'Nid oes unrhyw gludwyr yn cyfateb i’ch chwiliad.',
    resultsCount: (shown, total) =>
      `Yn dangos ${shown} allan o ${total} canlyniad`,
    pagination: {
      previous: 'Blaenorol',
      next: 'Nesaf'
    },
    add: 'Ychwanegu cludwr',
    addedBanner: {
      title: 'Llwyddiant',
      text: (name) => `Mae’r cludwr ${name} wedi’i ychwanegu`
    },
    errors: {
      transporterRequired: 'Dewiswch gludwr o’r rhestr',
      transporterNoLongerAvailable:
        'Dewiswch gludwr o’r rhestr. Nid yw’r un a ddewiswyd gennych ar gael mwyach.'
    }
  },
  transporterAdd: {
    title: 'Dewiswch fath o gludwr',
    warning:
      'Gwiriwch restr y cludwyr cyn ychwanegu cludwyr newydd, i osgoi dyblygu.',
    continueButton: 'Parhau',
    options: {
      Private: {
        text: 'Cludwr preifat'
      },
      Commercial: {
        text: 'Masnachol',
        hint: 'Dim ond cludwr masnachol o Ogledd Iwerddon y gall hwn fod.'
      }
    },
    errors: {
      transporterTypeRequired: 'Rhaid dewis math o gludwr'
    }
  },
  commercialTransporterDetails: {
    title: 'Ychwanegu cludwr masnachol',
    guidanceBannerTitle: 'Pwysig',
    guidanceTitle: 'Help gydag awdurdodiad cludwr',
    contactHeading: 'Rhowch fanylion cyswllt',
    cancelAndReturnToDashboard: 'Canslo a dychwelyd i’r dangosfwrdd',
    fields: {
      approvalNumber: 'Rhif awdurdodiad y cludwr',
      nameOrOrganisationName: 'Enw neu enw’r sefydliad',
      addressLine1: 'Llinell gyfeiriad 1',
      addressLine2: 'Llinell gyfeiriad 2 (dewisol)',
      townOrCity: 'Tref neu ddinas',
      county: 'Sir (dewisol)',
      postcode: 'Cod post neu god zip',
      country: 'Gwlad',
      email: 'Cyfeiriad e-bost',
      phone: 'Rhif ffôn'
    },
    phoneHint: 'Ar gyfer rhifau rhyngwladol, cynhwyswch god y wlad',
    country: 'Gogledd Iwerddon',
    errors: {
      approvalNumberRequired: 'Rhowch rif awdurdodiad y cludwr',
      nameRequired: 'Rhowch enw neu enw sefydliad',
      addressLine1Required: 'Rhowch linell gyfeiriad 1',
      townOrCityRequired: 'Rhowch dref neu ddinas',
      postcodeRequired: 'Rhowch god post neu god zip',
      emailRequired: 'Rhowch gyfeiriad e-bost',
      phoneRequired: 'Rhowch rif ffôn',
      approvalNumberMaxLength:
        'Rhaid i rif awdurdodiad y cludwr fod yn 255 nod neu lai',
      nameMaxLength: 'Rhaid i’r enw neu enw’r sefydliad fod yn 255 nod neu lai',
      addressLine1MaxLength:
        'Rhaid i linell gyfeiriad 1 fod yn 255 nod neu lai',
      addressLine2MaxLength:
        'Rhaid i linell gyfeiriad 2 fod yn 255 nod neu lai',
      townOrCityMaxLength: 'Rhaid i’r dref neu ddinas fod yn 100 nod neu lai',
      countyMaxLength: 'Rhaid i’r sir fod yn 100 nod neu lai',
      postcodeMaxLength:
        'Rhaid i’r cod post neu’r cod zip fod yn 12 nod neu lai',
      emailMaxLength: 'Rhaid i’r cyfeiriad e-bost fod yn 254 nod neu lai',
      phoneMaxLength: 'Rhaid i’r rhif ffôn fod yn 20 nod neu lai',
      phoneFormat: PHONE_FORMAT_ERROR,
      countryFixed:
        'Rhaid i gludwr masnachol rydych chi’n ei ychwanegu fod yng Ngogledd Iwerddon'
    }
  },
  privateTransporterDetails: {
    title: 'Ychwanegu cludwr preifat',
    contactHeading: 'Rhowch fanylion cyswllt',
    cancelAndReturnToDashboard: 'Canslo a dychwelyd i’r dangosfwrdd',
    fields: {
      nameOrOrganisationName: 'Enw neu enw’r sefydliad',
      addressLine1: 'Llinell gyfeiriad 1',
      addressLine2: 'Llinell gyfeiriad 2 (dewisol)',
      townOrCity: 'Tref neu ddinas',
      county: 'Sir (dewisol)',
      postcode: 'Cod post neu god zip',
      country: 'Gwlad',
      email: 'Cyfeiriad e-bost',
      phone: 'Rhif ffôn'
    },
    phoneHint: 'Ar gyfer rhifau rhyngwladol, cynhwyswch god y wlad',
    errors: {
      nameRequired: 'Rhowch enw neu enw sefydliad',
      addressLine1Required: 'Rhowch linell gyfeiriad 1',
      townOrCityRequired: 'Rhowch dref neu ddinas',
      postcodeRequired: 'Rhowch god post neu god zip',
      countryRequired: SELECT_A_COUNTRY,
      phoneRequired: 'Rhowch rif ffôn',
      emailRequired: 'Rhowch gyfeiriad e-bost',
      nameMaxLength: 'Rhaid i’r enw neu enw’r sefydliad fod yn 255 nod neu lai',
      addressLine1MaxLength:
        'Rhaid i linell gyfeiriad 1 fod yn 255 nod neu lai',
      addressLine2MaxLength:
        'Rhaid i linell gyfeiriad 2 fod yn 255 nod neu lai',
      townOrCityMaxLength: 'Rhaid i’r dref neu ddinas fod yn 100 nod neu lai',
      countyMaxLength: 'Rhaid i’r sir fod yn 100 nod neu lai',
      postcodeMaxLength:
        'Rhaid i’r cod post neu’r cod zip fod yn 12 nod neu lai',
      countryFromList: 'Dewiswch wlad o’r rhestr',
      countryNoLongerAvailable:
        "Nid yw'r wlad a arbedwyd ar gael mwyach. Dewiswch wlad o’r rhestr.",
      phoneMaxLength: 'Rhaid i’r rhif ffôn fod yn 20 nod neu lai',
      phoneFormat: PHONE_FORMAT_ERROR,
      emailMaxLength: 'Rhaid i’r cyfeiriad e-bost fod yn 254 nod neu lai'
    }
  }
}
