import { copyFor } from '../../../../../../../../shared/copy.js'
import { journeyCopy } from '../../../journey-copy/journey-copy.js'
import { dateText } from '../../../check-answers/view-model/rows/value-text.js'
import { copy as documentsEn } from '../../copy/copy.en.js'
import { copy as documentsCy } from '../../copy/copy.cy.js'
import { cellText } from '../../view-model/fragments/text.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'

const copy = copyFor({ en, cy })
const documentsCopy = copyFor({ en: documentsEn, cy: documentsCy })

const row = (key, text) => ({ key: { text: key }, value: { text } })

export const deleteDocumentSummaryRows = (entry) => [
  row(copy.referenceLabel, cellText(entry.accompanyingDocumentReference)),
  row(
    copy.typeLabel,
    cellText(documentsCopy.types[entry.accompanyingDocumentType])
  ),
  row(
    copy.dateOfIssueLabel,
    dateText(entry.accompanyingDocumentDateOfIssue) ?? journeyCopy.notApplicable
  ),
  row(copy.fileLabel, cellText(entry.filename))
]
