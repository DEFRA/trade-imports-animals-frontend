import { describe, expect, it } from 'vitest'

import { GERMINAL_CATTLE_CODE } from '../../test-support.js'
import { commodityLabelHtml, speciesLabelHtml } from './labels.js'

describe('#commodityLabelHtml', () => {
  it('Should show the code alone for a commodity with no name', () => {
    expect(commodityLabelHtml(GERMINAL_CATTLE_CODE, '')).toBe(
      GERMINAL_CATTLE_CODE
    )
  })

  it('Should bold a match in the commodity code', () => {
    expect(commodityLabelHtml(GERMINAL_CATTLE_CODE, '0511')).toBe(
      '<strong class="govuk-!-font-weight-bold">0511</strong>1000'
    )
  })
})

describe('#speciesLabelHtml', () => {
  it('Should bold the part of a species label the query matched, ignoring case', () => {
    expect(speciesLabelHtml({ speciesLatinName: 'Bos taurus' }, 'TAURUS')).toBe(
      'Bos <strong class="govuk-!-font-weight-bold">taurus</strong>'
    )
  })

  it('Should bold the part of a species label the query matched, ignoring accents', () => {
    expect(
      speciesLabelHtml({ speciesLatinName: 'Garcia felina' }, 'garcia')
    ).toBe('<strong class="govuk-!-font-weight-bold">Garcia</strong> felina')
    expect(
      speciesLabelHtml({ speciesLatinName: 'García felina' }, 'garcia')
    ).toBe('<strong class="govuk-!-font-weight-bold">García</strong> felina')
  })
})
