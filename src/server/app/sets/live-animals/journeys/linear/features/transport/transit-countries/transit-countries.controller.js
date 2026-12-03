import { copyFor } from '../../../../../../../shared/copy.js'
import { transitCountriesController } from '../../../../../../../shared/transport-pages/transit-countries/controller.js'
import {
  COUNTRY_FIELD,
  MAX_TRANSITED_COUNTRIES
} from '../../../../../../../shared/transport-pages/transit-countries/validate.js'
import { transitCountriesPage as page } from '../page.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'

export { COUNTRY_FIELD, MAX_TRANSITED_COUNTRIES }

export const { meta, routes } = transitCountriesController({
  page,
  copy: copyFor({ en, cy }).transitCountries
})
