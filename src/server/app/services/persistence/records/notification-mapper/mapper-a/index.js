import { readFulfilment } from '../../../../../bridge/read-fulfilment.js'
import { commodityLinesFromFulfilment } from '../shared/lines/from-fulfilment.js'
import { notificationFromFulfilment } from './sections/notification.js'

const readerThatSkipsUndeclared = (reader) => ({
  scalar: (obligation) =>
    obligation === undefined ? undefined : reader.scalar(obligation),
  records: (obligation) =>
    obligation === undefined ? {} : reader.records(obligation),
  groupFulfilmentIndexes: (group, descendants, ...rest) =>
    group === undefined
      ? []
      : reader.groupFulfilmentIndexes(
          group,
          descendants.filter((obligation) => obligation !== undefined),
          ...rest
        )
})

export const fulfilmentToNotification = (fulfilment, referenceNumber) => {
  const reader = readerThatSkipsUndeclared(readFulfilment(fulfilment))
  const lines = commodityLinesFromFulfilment(reader)
  return notificationFromFulfilment(reader, referenceNumber, lines)
}
