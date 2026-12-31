import { copyFor } from '../../../../../../../../shared/copy.js'
import { dayMonthYearText } from '../../../../../../../../shared/kit.js'
import { copy as en } from '../../copy/copy.en.js'
import { copy as cy } from '../../copy/copy.cy.js'

const copy = copyFor({ en, cy })

const NOT_PROVIDED = copy.notProvided

export const cellText = (value) => (value ?? '').trim() || NOT_PROVIDED

export const dateText = (value) => dayMonthYearText(value) ?? NOT_PROVIDED
