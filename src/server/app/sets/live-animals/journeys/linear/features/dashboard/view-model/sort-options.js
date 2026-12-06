import { copyFor } from '../../../../../../../shared/copy.js'
import { NOTIFICATION_SORT_OPTIONS } from '../notification-helper.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'

export const sortOptions = () =>
  NOTIFICATION_SORT_OPTIONS.map(({ value, copyKey }) => ({
    value,
    text: copyFor({ en, cy }).sort.options[copyKey]
  }))
