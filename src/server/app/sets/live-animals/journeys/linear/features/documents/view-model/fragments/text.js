import { copyFor } from '../../../../../../../../shared/copy.js'
import { dateText as dayMonthYearText } from '../../../check-answers/view-model/rows/value-text.js'
import { copy as en } from '../../copy/copy.en.js'
import { copy as cy } from '../../copy/copy.cy.js'

const copy = copyFor({ en, cy })

const NOT_PROVIDED = copy.notProvided

export const cellText = (value) => (value ?? '').trim() || NOT_PROVIDED

export const dateText = (value) => dayMonthYearText(value) ?? NOT_PROVIDED
