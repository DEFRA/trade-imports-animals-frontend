// MACHINE-DRAFT Welsh — not reviewed by a translator. Do not ship user-facing without Welsh Language Standards sign-off.
const SELECT_ONE = 'Dewiswch un'

export const copy = {
  title: 'Prif reswm mewnforio',
  legend: 'Beth yw prif reswm mewnforio’r anifeiliaid?',
  reasonHints: {
    internalMarket:
      'Ar gyfer llwythi y bwriedir eu gwerthu neu eu defnyddio ym Mhrydain Fawr (Cymru, Lloegr neu’r Alban).',
    transit:
      'Ar gyfer llwythi sy’n symud drwy Brydain Fawr er mwyn teithio’n uniongyrchol i drydedd wlad, a fydd yn dod i mewn i Brydain Fawr mewn un porthladd neu faes awyr ac yn gadael o un gwahanol yng Nghymru, Lloegr neu’r Alban.'
  },
  purpose: {
    legend: 'Diben yn y farchnad fewnol',
    hints: {
      'transfer-of-ownership-sale-gift':
        'Unrhyw symudiad llwyth sydd â’r nod o werthu’r llwyth neu drosglwyddo perchnogaeth y llwyth o un person neu endid i’r llall.',
      breeding:
        'Llwythi ar gyfer atgenhedlu. Mae hyn yn cynnwys anifeiliaid a chynhyrchion germinol y bwriedir iddynt gyfrannu at gronfa enynnol rhaglen fridio, gwella ansawdd da byw, neu gynhyrchu epil.',
      research:
        'Anifeiliaid a chynhyrchion germinol i’w defnyddio mewn ymchwil wyddonol neu feddygol.',
      production:
        'Anifeiliaid a chynhyrchion germinol sy’n cael eu ffermio i gynhyrchu cig, llaeth, wyau, gwlân neu unrhyw gynnyrch neu is-gynnyrch anifail arall.'
    }
  },
  country: {
    label: 'Gwlad gyrchfan',
    selectText: SELECT_ONE,
    searchPlaceholder: SELECT_ONE,
    noResults: 'Dim gwledydd wedi’u darganfod'
  },
  port: {
    label: 'Porthladd ymadael',
    selectText: SELECT_ONE,
    searchPlaceholder: SELECT_ONE,
    noResults: 'Dim porthladdoedd wedi’u darganfod'
  },
  errors: {
    purposeRequired: 'Dewiswch ddiben yn y farchnad fewnol',
    countryRequired: 'Dewiswch wlad gyrchfan',
    countryNoLongerAvailable:
      "Nid yw'r wlad gyrchfan a arbedwyd ar gael mwyach. Dewiswch wlad o’r rhestr.",
    portRequired: 'Dewiswch borthladd ymadael',
    portNoLongerAvailable:
      "Nid yw'r porthladd ymadael a arbedwyd ar gael mwyach. Dewiswch borthladd o’r rhestr."
  }
}
