export const commodityLine = {
  id: '20e5f607-1829-4c3d-8abc-06d7e8f9a0b2',
  name: 'commodityLines',
  requires: {
    minEntries: 1,
    errorCode: 'obligation.commodityLine.atLeastOne'
  }
}

export const commodityCode = {
  id: '21f60718-192a-4d4e-8bcd-17e8f9a0b1c3',
  name: 'commodityCode',
  within: commodityLine,
  status: 'mandatory'
}

export const speciesLatinName = {
  id: '2318293a-3b4c-4f60-8def-39a0b1c2d3e5',
  name: 'speciesLatinName',
  within: commodityLine,
  status: 'mandatory'
}

export const speciesCommonName = {
  id: 'c8824345-0a1a-421d-8f35-f932fa1874f7',
  name: 'speciesCommonName',
  within: commodityLine,
  status: 'optional'
}
