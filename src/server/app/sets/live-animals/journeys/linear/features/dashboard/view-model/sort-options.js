import { sharedCopy } from '../../../../../../../shared/kit.js'
import { NOTIFICATION_SORT_OPTIONS } from '../notification-helper.js'

export const sortOptions = () =>
  NOTIFICATION_SORT_OPTIONS.map(({ value, copyKey }) => ({
    value,
    text: sharedCopy.notificationSort[copyKey]
  }))
