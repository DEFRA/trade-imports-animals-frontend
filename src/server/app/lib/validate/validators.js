import Joi from 'joi'

import { isDateTextShape, isRealDate, parseDateText } from './calendar.js'
import { copyFor } from '../../shared/copy.js'
import { validatorDefaults as en } from '../../shared/copy.en.js'
import { validatorDefaults as cy } from '../../shared/copy.cy.js'

const defaults = copyFor({ en, cy })

const POSTCODE = /^[A-Za-z]{1,2}\d[A-Za-z\d]?\s*\d[A-Za-z]{2}$/
const VEHICLE_REG = /^[A-Za-z]{2}\d{2}\s?[A-Za-z]{3}$/
const PHONE_ALLOWED = /^[0-9+()\-.,;\s]+$/
const TIME_24_HOUR = /^([01]\d|2[0-3]):[0-5]\d$/
const UK_PHONE_MIN_DIGITS = 7
const UK_PHONE_MAX_DIGITS = 15
const INVALID_ERROR_CODE = 'any.invalid'
const ONLY_ERROR_CODE = 'any.only'
const RANGE_ERROR_CODE = 'date.range'
const FORMAT_ERROR_CODE = 'date.format'
const NUMBER_ERROR_CODE = 'number.base'
const NUMBER_MIN_ERROR_CODE = 'number.min'
const NUMBER_MAX_ERROR_CODE = 'number.max'
const DECIMAL_PLACES_ERROR_CODE = 'number.precision'
const DECIMAL_TEXT = /^\d+(\.\d+)?$/

const single = (name, rule) => Joi.object({ [name]: rule }).unknown(true)

export const compose = (...schemas) =>
  schemas.reduce(
    (combined, schema) => combined.concat(schema),
    Joi.object({}).unknown(true)
  )

export const requiredText = (name, message) =>
  single(
    name,
    Joi.string().trim().required().messages({
      'string.empty': message,
      'any.required': message
    })
  )

export const requiredExactDigits = (name, digitCount, messages) =>
  single(
    name,
    Joi.string().required().length(digitCount).pattern(/^\d+$/).messages({
      'string.empty': messages.required,
      'any.required': messages.required,
      'string.length': messages.length,
      'string.pattern.base': messages.digitsOnly
    })
  )

export const optionalText = (name) =>
  single(name, Joi.string().trim().allow(''))

export const maxText = (name, max, message) =>
  single(
    name,
    Joi.string()
      .trim()
      .allow('')
      .max(max)
      .messages({ 'string.max': message ?? defaults.maxLength(max) })
  )

/**
 * Save-blocking text with a length cap.
 * @param {string} name
 * @param {number} max
 * @param {object} messages
 * @param {string} messages.required - Shown when the value is blank or absent.
 * @param {string} [messages.maxLength] - Shown when the value is over the cap.
 */
export const requiredMaxText = (name, max, messages) =>
  single(
    name,
    Joi.string()
      .trim()
      .required()
      .max(max)
      .messages({
        'string.empty': messages.required,
        'any.required': messages.required,
        'string.max': messages.maxLength ?? defaults.maxLength(max)
      })
  )

export const requiredEmail = (name, max, messages) =>
  single(
    name,
    Joi.string()
      .trim()
      .required()
      .max(max)
      .email({ tlds: { allow: false } })
      .messages({
        'string.empty': messages.required,
        'any.required': messages.required,
        'string.max': messages.maxLength ?? defaults.maxLength(max),
        'string.email': messages.format
      })
  )

export const pattern = (name, regex, message) =>
  single(
    name,
    Joi.string()
      .trim()
      .allow('')
      .pattern(regex)
      .messages({ 'string.pattern.base': message })
  )

export const postcode = (name, message = defaults.postcode) =>
  pattern(name, POSTCODE, message)

export const vehicleReg = (name, message = defaults.vehicleReg) =>
  pattern(name, VEHICLE_REG, message)

export const ukPhone = (name, message = defaults.ukPhone) =>
  single(
    name,
    Joi.string()
      .trim()
      .allow('')
      .pattern(PHONE_ALLOWED)
      .custom((raw, helpers) => {
        const digits = raw.replace(/\D/g, '')
        if (
          digits.length < UK_PHONE_MIN_DIGITS ||
          digits.length > UK_PHONE_MAX_DIGITS
        ) {
          return helpers.error(INVALID_ERROR_CODE)
        }
        return raw
      })
      .messages({
        'string.pattern.base': message,
        [INVALID_ERROR_CODE]: message
      })
  )

/**
 * Save-blocking membership of an allow-list. An empty allow-list rejects every
 * value.
 * @param {string} name
 * @param {readonly string[]} values - the values the field accepts.
 * @param {string | { required: string, only?: string }} messageOrMessages -
 * shown when the value is blank or absent (`required`), and when it is
 * unknown (`only`, defaulting to `required`).
 */
export const requiredOneOf = (name, values, messageOrMessages) => {
  const messages =
    typeof messageOrMessages === 'string'
      ? { required: messageOrMessages, only: messageOrMessages }
      : {
          required: messageOrMessages.required,
          only: messageOrMessages.only ?? messageOrMessages.required
        }
  const membership =
    values.length === 0
      ? Joi.string()
          .trim()
          .required()
          .custom((_raw, helpers) => helpers.error(ONLY_ERROR_CODE))
      : Joi.string()
          .trim()
          .required()
          .custom((raw, helpers) => {
            if (!values.includes(raw)) {
              return helpers.error(ONLY_ERROR_CODE)
            }
            return raw
          })
  return single(
    name,
    membership.messages({
      'string.empty': messages.required,
      'any.required': messages.required,
      [ONLY_ERROR_CODE]: messages.only
    })
  )
}

export const oneOf = (name, values, message = defaults.oneOf) =>
  single(
    name,
    Joi.string()
      .allow('')
      .valid('', ...values)
      .messages({ 'any.only': message })
  )

/**
 * A value that is one of the given options, or blank. A value that is not
 * one of the options is read as blank and gives no error.
 * @param {string} name
 * @param {string[]} values
 */
export const oneOfOrBlank = (name, values) =>
  single(
    name,
    Joi.any()
      .empty(Joi.any().invalid('', ...values))
      .default('')
  )

const wholeNumberInRange = (min, max) => (raw, helpers) => {
  if (!/^-?\d+$/.test(raw)) {
    return helpers.error(NUMBER_ERROR_CODE)
  }
  const parsed = BigInt(raw)
  if (min != null && parsed < BigInt(min)) {
    return helpers.error(NUMBER_MIN_ERROR_CODE)
  }
  if (max != null && parsed > BigInt(max)) {
    return helpers.error(NUMBER_MAX_ERROR_CODE)
  }
  if (max == null && !Number.isFinite(Number(raw))) {
    return helpers.error(NUMBER_ERROR_CODE)
  }
  return raw
}

/**
 * Save-blocking whole number in a range; blank passes.
 * @param {string} name
 * @param {object} [options]
 * @param {number | bigint} [options.min] - Inclusive lower bound, compared
 * exactly at any size.
 * @param {number | bigint} [options.max] - Inclusive upper bound, compared
 * exactly at any size.
 * @param {object} [options.messages] - Shown for every out-of-range or
 * non-numeric value, when the field has one message for every case.
 * @param {string} [options.messages.invalid] - Shown when the value is not a
 * whole number, and when it falls below the lower bound.
 * @param {string} [options.messages.max] - Shown when the value is above the
 * upper bound, falling back to `messages.invalid` when not given.
 */
export const integerInRange = (name, { min, max, messages } = {}) =>
  single(
    name,
    Joi.string()
      .trim()
      .allow('')
      .custom(wholeNumberInRange(min, max))
      .messages({
        [NUMBER_ERROR_CODE]: messages?.invalid ?? defaults.wholeNumber,
        [NUMBER_MIN_ERROR_CODE]:
          messages?.invalid ?? defaults.numberBetween(min, max),
        [NUMBER_MAX_ERROR_CODE]:
          messages?.max ?? messages?.invalid ?? defaults.numberBetween(min, max)
      })
  )

const decimalWithinLimits =
  ({ max, maxDecimalPlaces }) =>
  (raw, helpers) => {
    if (!DECIMAL_TEXT.test(raw) || Number(raw) <= 0) {
      return helpers.error(NUMBER_ERROR_CODE)
    }
    if (Number(raw) > max) {
      return helpers.error(NUMBER_MAX_ERROR_CODE)
    }
    const decimalPlaces = raw.split('.')[1]?.length ?? 0
    return decimalPlaces > maxDecimalPlaces
      ? helpers.error(DECIMAL_PLACES_ERROR_CODE)
      : raw
  }

/**
 * A decimal number greater than 0 within the given range and decimal
 * places; a blank value is accepted. The value is
 * digits with an optional decimal part, with no sign, commas or units, and
 * surrounding spaces are ignored. The checks run in order and the first to
 * fail gives its message.
 * @param {string} name
 * @param {object} options
 * @param {number} options.max - Inclusive upper bound.
 * @param {number} options.maxDecimalPlaces - Most digits allowed after the
 * decimal point.
 * @param {object} options.messages
 * @param {string} options.messages.invalid - Shown when the value is not a
 * number greater than 0.
 * @param {string} options.messages.max - Shown when the value is above the
 * upper bound.
 * @param {string} options.messages.decimalPlaces - Shown when the value has
 * more decimal places than allowed.
 */
export const decimalInRange = (name, { max, maxDecimalPlaces, messages }) =>
  single(
    name,
    Joi.string()
      .trim()
      .allow('')
      .custom(decimalWithinLimits({ max, maxDecimalPlaces }))
      .messages({
        [NUMBER_ERROR_CODE]: messages.invalid,
        [NUMBER_MAX_ERROR_CODE]: messages.max,
        [DECIMAL_PLACES_ERROR_CODE]: messages.decimalPlaces
      })
  )

/**
 * Save-blocking whole number in a range.
 * @param {string} name
 * @param {object} options
 * @param {number | bigint} [options.min] - Inclusive lower bound, compared
 * exactly at any size.
 * @param {number | bigint} [options.max] - Inclusive upper bound, compared
 * exactly at any size.
 * @param {object} options.messages
 * @param {string} options.messages.required - Shown when the value is blank or
 * absent.
 * @param {string} [options.messages.invalid] - Shown when the value is not a
 * whole number, and when it falls below the lower bound.
 * @param {string} [options.messages.max] - Shown when the value is above the
 * upper bound, falling back to `messages.invalid` when not given.
 */
export const requiredIntegerInRange = (name, { min, max, messages }) =>
  single(
    name,
    Joi.string()
      .trim()
      .required()
      .custom(wholeNumberInRange(min, max))
      .messages({
        'string.empty': messages.required,
        'any.required': messages.required,
        [NUMBER_ERROR_CODE]: messages.invalid ?? defaults.wholeNumber,
        [NUMBER_MIN_ERROR_CODE]:
          messages.invalid ?? defaults.numberBetween(min, max),
        [NUMBER_MAX_ERROR_CODE]:
          messages.max ?? messages.invalid ?? defaults.numberBetween(min, max)
      })
  )

const dateFillState = (filledCount, totalCount) => {
  if (filledCount === 0) {
    return 'empty'
  }
  if (filledCount < totalCount) {
    return 'partial'
  }
  return 'complete'
}

const isValidCalendarDate = (parts) => {
  const [parsedDay, parsedMonth, parsedYear] = parts.map(Number)
  return isRealDate(parsedYear, parsedMonth, parsedDay)
}

export const dateParts = (name, message = defaults.date) => {
  const dayKey = `${name}-day`
  const monthKey = `${name}-month`
  const yearKey = `${name}-year`
  return Joi.object({
    [dayKey]: Joi.any()
      .custom((day, helpers) => {
        const siblings = helpers.state.ancestors[0] ?? {}
        const parts = [day, siblings[monthKey], siblings[yearKey]].map((part) =>
          String(part ?? '').trim()
        )
        const filled = parts.filter((part) => part !== '')
        const fill = dateFillState(filled.length, parts.length)
        if (fill === 'empty') {
          return day
        }
        if (fill === 'partial') {
          return helpers.error(INVALID_ERROR_CODE)
        }
        return isValidCalendarDate(parts)
          ? day
          : helpers.error(INVALID_ERROR_CODE)
      })
      .messages({ [INVALID_ERROR_CODE]: message }),
    [monthKey]: Joi.any(),
    [yearKey]: Joi.any()
  }).unknown(true)
}

const isOutsideBounds = (date, min, max) =>
  (min != null && date.getTime() < min.getTime()) ||
  (max != null && date.getTime() > max.getTime())

const dateWithinBounds = (min, max) => (raw, helpers) => {
  if (!isDateTextShape(String(raw).trim())) {
    return helpers.error(FORMAT_ERROR_CODE)
  }
  const parsed = parseDateText(raw)
  if (!parsed) {
    return helpers.error(INVALID_ERROR_CODE)
  }
  return isOutsideBounds(parsed, min, max)
    ? helpers.error(RANGE_ERROR_CODE)
    : raw
}

/**
 * Blank passes.
 * @param {string} name
 * @param {object} [options]
 * @param {Date} [options.min] - Inclusive, midnight UTC. Build bounds with the
 * `calendar.js` helpers.
 * @param {Date} [options.max] - Inclusive, midnight UTC, same contract.
 * @param {string} [options.invalidMessage] - Shown when the value is in the
 * day/month/four-digit-year shape but is not a real calendar date, when the
 * value is out of range but no `rangeMessage` is given, and when the value is
 * not in that shape but no `formatMessage` is given.
 * @param {string} [options.formatMessage] - Shown when the value is not in the
 * day/month/four-digit-year shape.
 * @param {string} [options.rangeMessage] - Shown when a real date falls outside
 * the bounds.
 */
export const dateTextInRange = (
  name,
  { min, max, invalidMessage = defaults.date, formatMessage, rangeMessage } = {}
) =>
  single(
    name,
    Joi.string()
      .trim()
      .allow('')
      .custom(dateWithinBounds(min, max))
      .messages({
        [FORMAT_ERROR_CODE]: formatMessage ?? invalidMessage,
        [INVALID_ERROR_CODE]: invalidMessage,
        [RANGE_ERROR_CODE]: rangeMessage ?? invalidMessage
      })
  )

export const dateText = (name, message = defaults.date) =>
  dateTextInRange(name, { invalidMessage: message })

export const requiredDateTextInRange = (name, { min, max, messages }) =>
  single(
    name,
    Joi.string()
      .trim()
      .required()
      .custom(dateWithinBounds(min, max))
      .messages({
        'string.empty': messages.required,
        'any.required': messages.required,
        [FORMAT_ERROR_CODE]: messages.invalid ?? defaults.date,
        [INVALID_ERROR_CODE]: messages.invalid ?? defaults.date,
        [RANGE_ERROR_CODE]: messages.range ?? messages.invalid ?? defaults.date
      })
  )

export const requiredTime = (name, messages) =>
  single(
    name,
    Joi.string()
      .trim()
      .required()
      .pattern(TIME_24_HOUR)
      .messages({
        'string.empty': messages.required,
        'any.required': messages.required,
        'string.pattern.base': messages.invalid ?? defaults.time
      })
  )

export const requiredDateText = (name, messages) =>
  requiredDateTextInRange(name, { messages })
