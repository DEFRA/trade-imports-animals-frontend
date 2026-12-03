import { copyFor } from '../../../../../../../shared/copy.js'
import { viewHeaderFor } from '../../../../../../../shared/review-page/view-header.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'

const copy = copyFor({ en, cy })

export const viewHeader = (journey) => viewHeaderFor(copy, journey)
