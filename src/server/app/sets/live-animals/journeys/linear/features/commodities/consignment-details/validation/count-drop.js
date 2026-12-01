import { pagePath } from '../../../../../../../../shared/paths.js'
import * as kit from '../../../../../../../../shared/kit.js'
import { copyFor } from '../../../../../../../../shared/copy.js'
import { animalIdentificationPage } from '../../page.js'
import { copy as en } from '../../copy/copy.en.js'
import { copy as cy } from '../../copy/copy.cy.js'
import { identificationCardAnchor } from '../../animal-identification/card/error-summary.js'
import { animalsField } from '../fields.js'
import { speciesLabel } from '../../../../../../../../shared/commodity-search-page/species-label.js'

const copy = copyFor({ en, cy }).consignmentDetails

export const countDropIssueFor = (request, { index, entry }, values) => {
  const records = (entry.animalIdentifiers ?? []).length
  const value = values[animalsField(index)]
  if (records === 0 || value === '') {
    return []
  }
  const entered = Number(value)
  if (!Number.isInteger(entered) || entered >= records) {
    return []
  }
  return [
    {
      field: animalsField(index),
      text: copy.errors.countDrop(records, speciesLabel(entry), entered),
      href: `${kit.carryTrail(
        request,
        pagePath(request.params.journeyId, animalIdentificationPage.slug)
      )}#${identificationCardAnchor(index)}`
    }
  ]
}

export const countDropIssues = (request, lines, values) =>
  lines.flatMap((line) => countDropIssueFor(request, line, values))
