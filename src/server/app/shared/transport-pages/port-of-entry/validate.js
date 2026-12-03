import {
  compose,
  dateTextInRange,
  maxText,
  oneOf,
  pageValidation,
  requiredOneOf
} from '../../../lib/validate/index.js'
import { dateTextOf, readDateAnswer } from '../../kit.js'
import * as ports from '../../../services/ports/index.js'
import * as transportReference from '../../../services/transport-reference/index.js'
import { arrivalWindow } from './arrival-window.js'

const meansOfTransportRule = (copy, stored) => {
  const codes = transportReference.meansOfTransport()
  return stored
    ? oneOf('meansOfTransport', codes)
    : requiredOneOf(
        'meansOfTransport',
        codes,
        copy.errors.meansOfTransportRequired
      )
}

const portMessage = (copy, stored) =>
  stored ? copy.errors.portNoLongerAvailable : undefined

const arrivalDateRangeMessage = (copy, stored, dateWindow) =>
  stored
    ? copy.errors.arrivalDateNoLongerInWindow
    : copy.errors.arrivalDateOutOfRange(dateWindow.minText, dateWindow.maxText)

const portOfEntryFields =
  (copy) =>
  async (_values, { dateWindow = arrivalWindow(), stored } = {}) => {
    const TRANSPORT_FIELD_MAX_LENGTH = 58
    const portCodes = (await ports.list()).map((port) => port.code)
    return compose(
      dateTextInRange('arrivalDateAtPort', {
        min: dateWindow.min,
        max: dateWindow.max,
        invalidMessage: copy.errors.arrivalDateInvalid,
        rangeMessage: arrivalDateRangeMessage(copy, stored, dateWindow)
      }),
      oneOf('portOfEntry', portCodes, portMessage(copy, stored)),
      meansOfTransportRule(copy, stored),
      maxText(
        'transportIdentification',
        TRANSPORT_FIELD_MAX_LENGTH,
        copy.errors.identificationMaxLength
      ),
      maxText(
        'transportDocumentReference',
        TRANSPORT_FIELD_MAX_LENGTH,
        copy.errors.documentReferenceMaxLength
      )
    )
  }

/**
 * The port of entry page's validation, worded by a set's copy.
 * @param {object} copy - the set's `portOfEntry` copy.
 */
export const portOfEntryValidation = (copy) =>
  pageValidation({
    fields: portOfEntryFields(copy),
    fromPayload: (payload) => ({
      arrivalDateAtPort: String(payload.arrivalDateAtPort ?? '').trim(),
      portOfEntry: payload.portOfEntry ?? '',
      meansOfTransport: payload.meansOfTransport ?? '',
      transportIdentification: (payload.transportIdentification ?? '').trim(),
      transportDocumentReference: (
        payload.transportDocumentReference ?? ''
      ).trim()
    }),
    fromAnswers: (answers) => ({
      arrivalDateAtPort: dateTextOf(answers.arrivalDateAtPort),
      portOfEntry: answers.portOfEntry ?? '',
      meansOfTransport: answers.meansOfTransport ?? '',
      transportIdentification: answers.transportIdentification ?? '',
      transportDocumentReference: answers.transportDocumentReference ?? ''
    }),
    toAnswers: (values) => ({
      ...values,
      arrivalDateAtPort: readDateAnswer(values, 'arrivalDateAtPort')
    })
  })
