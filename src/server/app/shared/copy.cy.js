// MACHINE-DRAFT Welsh — not reviewed by a translator. Do not ship user-facing without Welsh Language Standards sign-off.
export const copy = {
  layout: {
    serviceName: 'Gwasanaeth hysbysu mewnforio',
    errorTitlePrefix: 'Gwall: ',
    govukSuffix: 'GOV.UK',
    back: 'Yn ôl',
    phaseBanner: {
      tag: 'Alffa',
      bodyPrefix: "Gwasanaeth newydd yw hwn. Helpwch ni i'w wella —",
      feedbackLinkText: 'rhowch eich adborth drwy e-bost'
    },
    serviceNavigation: {
      menuButton: 'Dewislen',
      dashboard: 'Dangosfwrdd',
      addressBook: 'Llyfr cyfeiriadau',
      manageAccount: 'Rheoli cyfrif',
      logOut: 'Allgofnodi'
    },
    footer: {
      privacy: 'Preifatrwydd',
      cookies: 'Cwcis',
      accessibility: 'Datganiad hygyrchedd'
    }
  },
  unauthorised: {
    title: "Mae'n ddrwg gennym, ni allwn eich mewngofnodi",
    heading: "Mae'n ddrwg gennym, ni allwn eich mewngofnodi.",
    bodyPrefix: 'Rhowch',
    signInLinkText: 'gynnig arall arni'
  },
  errorSummary: {
    title: 'Mae problem'
  },
  recoverableError: {
    title: 'Mae problem',
    body: "Mae'n ddrwg gennym, mae problem gyda'r gwasanaeth. Mae eich atebion ar y dudalen hon wedi'u cadw. Rhowch gynnig arall arni ymhen ychydig funudau."
  },
  dateExample: 'Er enghraifft, 27/3/2026',
  notApplicable: 'Amherthnasol',
  errorPage: {
    notFound: 'Heb ddod o hyd i’r dudalen',
    forbidden: 'Gwaharddedig',
    unauthorized: 'Mae angen i chi fewngofnodi i weld y dudalen hon',
    badRequest: 'Mae problem gyda’ch cais',
    unexpected: 'Aeth rhywbeth o’i le'
  },
  staleActionRejected: {
    title: 'Mae’r hysbysiad wedi cael ei ddiweddaru',
    body: 'Cafodd yr hysbysiad hwn ei ddiweddaru ers i chi ei agor. Adolygwch y manylion a rhowch gynnig arall arni.'
  },
  notificationActions: {
    view: {
      text: 'Gweld'
    },
    amend: {
      text: 'Diwygio'
    },
    resume: {
      text: 'Ailddechrau'
    },
    cancelAmend: {
      text: 'Canslo diwygiad'
    },
    copy: {
      text: 'Copïo fel un newydd'
    },
    delete: {
      text: 'Dileu',
      successTitle: "Hysbysiad wedi'i ddileu",
      successBody: "Mae'r hysbysiad wedi cael ei ddileu."
    }
  },
  notificationSort: {
    arrivalNewest: 'Cyrraedd (mwyaf newydd i’r hynaf)',
    arrivalOldest: 'Cyrraedd (hynaf i’r mwyaf newydd)',
    createdNewest: 'Dyddiad creu (mwyaf newydd i’r hynaf)',
    createdOldest: 'Dyddiad creu (hynaf i’r mwyaf newydd)'
  },
  saveActions: {
    saveAndContinue: 'Cadw a pharhau',
    saveAndReturnToHub: "Cadw a dychwelyd i'r trosolwg",
    cancelAndReturnToHub: "Canslo a dychwelyd i'r trosolwg"
  },
  journeyStrip: {
    draft: 'Drafft',
    submitted: "Wedi'i gyflwyno",
    amend: 'Diwygio',
    cancelAmend: 'Canslo diwygio',
    deleted: "Wedi'i ddileu"
  },
  addressHandshake: {
    addNewAddress: 'Ychwanegu cyfeiriad newydd',
    addedBanner: {
      title: 'Llwyddiant',
      text: (name) =>
        `Mae cyfeiriad ${name} wedi'i ychwanegu at eich llyfr cyfeiriadau`
    },
    errors: {
      notFound:
        "Ni ellid dod o hyd i'r cyfeiriad yn eich llyfr cyfeiriadau. Dewiswch gyfeiriad arall neu ceisiwch ei ychwanegu eto.",
      unavailable:
        "Ni ellid cyrchu'r llyfr cyfeiriadau. Mae eich atebion ar y dudalen hon wedi'u cadw. Rhowch gynnig arall arni ymhen ychydig funudau."
    }
  }
}

export const validatorDefaults = {
  oneOf: 'Dewiswch opsiwn dilys',
  postcode: 'Rhowch god post dilys',
  vehicleReg: 'Rhowch rif cofrestru dilys',
  ukPhone: 'Rhowch rif ffôn dilys yn y DU',
  date: 'Rhowch ddyddiad dilys',
  time: 'Rhowch amser go iawn, fel 14:30',
  wholeNumber: 'Rhowch rif cyfan',
  maxLength: (max) => `Rhowch ${max} nod neu lai`,
  numberBetween: (min, max) => `Rhowch rif rhwng ${min} a ${max}`
}
