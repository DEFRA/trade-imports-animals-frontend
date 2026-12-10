import { journeyCopy } from '../../../journey-copy/journey-copy.js'
import { isBlank } from '../../../../../../../../lib/answered.js'
import { copyFor } from '../../../../../../../../shared/copy.js'
import { escapeHtml } from '../../../../../../../../../../shared/escape-html.js'
import { copy as en } from '../../copy/copy.en.js'
import { copy as cy } from '../../copy/copy.cy.js'

const copy = copyFor({ en, cy })

const NOT_APPLICABLE = journeyCopy.notApplicable

export const valueText = (value) => {
  if (isBlank(value)) {
    return NOT_APPLICABLE
  }
  if (typeof value === 'number') {
    return value.toString()
  }
  return value
}

export const notApplicableCell = () => ({ text: NOT_APPLICABLE, empty: true })

export const missingCell = () => ({
  html: `<span class="govuk-visually-hidden">${escapeHtml(copy.missing)}</span>`
})
