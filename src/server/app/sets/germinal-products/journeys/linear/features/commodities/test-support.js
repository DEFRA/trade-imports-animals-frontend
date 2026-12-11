export const GERMINAL_CATTLE_CODE = '05111000'
export const GERMINAL_OTHER_CODE = '05119985'

export const BOS_TAURUS_ROW = {
  commodityCode: GERMINAL_CATTLE_CODE,
  speciesLatinName: 'Bos taurus',
  speciesCommonName: 'Domestic Cattle'
}

export const BISON_BISON_ROW = {
  commodityCode: GERMINAL_CATTLE_CODE,
  speciesLatinName: 'Bison bison',
  speciesCommonName: 'American Bison'
}

export const EQUUS_CABALLUS_ROW = {
  commodityCode: GERMINAL_OTHER_CODE,
  speciesLatinName: 'Equus caballus',
  speciesCommonName: 'Horse'
}

export const commodityLinesFixture = (...rowAndQuantities) =>
  rowAndQuantities.map(([row, quantity], index) => ({
    index,
    entry: { ...row, quantity }
  }))
