export const copy = {
  title: 'Gwasanaeth hysbysu mewnforio',
  body:
    'Defnyddiwch y gwasanaeth hwn i roi gwybod i’r awdurdodau am ' +
    'cynhyrchion germinol rydych chi’n eu mewnforio. Byddwch yn ateb cyfres ' +
    'fer o gwestiynau am y llwyth, yna’n cyflwyno eich hysbysiad.',
  startButton: 'Dechrau hysbysiad newydd',
  notificationsHeading: 'Eich hysbysiadau',
  search: {
    heading: 'Hidlo hysbysiadau',
    label: 'Allweddair neu gyfeirnod',
    button: 'Chwilio',
    noResults: 'Ni chanfuwyd unrhyw hysbysiadau'
  },
  table: {
    reference: 'Cyfeirnod',
    status: 'Statws',
    commodity: 'Nwydd',
    origin: 'Tarddiad',
    arrival: 'Cyrraedd y gyrchfan',
    consignor: 'Traddodwr',
    consignee: 'Derbynnydd',
    created: 'Dyddiad creu',
    submitted: 'Dyddiad cyflwyno',
    actions: 'Camau gweithredu'
  },
  sort: {
    label: 'Trefnu yn ôl',
    update: 'Diweddaru’r drefn'
  },
  pagination: {
    previous: 'Blaenorol',
    next: 'Nesaf',
    results: {
      none: 'Dim canlyniadau',
      one: 'Yn dangos 1 canlyniad',
      oneOf: (item, total) => `Yn dangos ${item} o ${total} o ganlyniadau`,
      many: (start, end, total) =>
        `Yn dangos ${start} i ${end} o ${total} o ganlyniadau`
    }
  },
  notSubmitted: 'Heb ei gyflwyno',
  actionHidden: (reference) => `hysbysiad ${reference}`,
  emptyText: 'Nid ydych wedi dechrau unrhyw hysbysiadau yn y sesiwn hon.'
}
