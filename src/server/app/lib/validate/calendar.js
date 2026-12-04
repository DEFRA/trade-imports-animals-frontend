import { format, isValid, parse } from 'date-fns'

import { SERVICE_TIME_ZONE } from './service-time-zone.js'

const DATE_TEXT_FORMAT = 'd/M/yyyy'
const DATE_TEXT_SHAPE = /^\d{1,2}\/\d{1,2}\/\d{4}$/
const MONTHS_IN_YEAR = 12
const YEAR_DIGITS = 4
const MONTH_DIGITS = 2
const DAY_DIGITS = 2

export { SERVICE_TIME_ZONE }

/**
 * @param {number} year
 * @param {number} month - 1-based (1 = January).
 * @param {number} day
 */
export const isRealDate = (year, month, day) => {
  if (![year, month, day].every(Number.isInteger)) {
    return false
  }
  if (month < 1 || month > MONTHS_IN_YEAR) {
    return false
  }
  if (day < 1) {
    return false
  }
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

/**
 * @param {Date} date
 * @returns {Date} Midnight UTC on the same calendar day.
 */
export const startOfUtcDay = (date) =>
  new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  )

/**
 * @param {Date} date
 * @param {string} timeZone - An IANA zone name.
 * @returns {Date} Midnight UTC standing for the calendar day the instant falls
 * on in `timeZone`.
 */
export const startOfDayInZone = (date, timeZone) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date)
  const partValue = (type) =>
    Number(parts.find((part) => part.type === type).value)
  return new Date(
    Date.UTC(partValue('year'), partValue('month') - 1, partValue('day'))
  )
}

/**
 * @param {Date} date
 * @param {number} days - May be negative.
 * @returns {Date} Midnight UTC, `days` whole days away.
 */
export const addUtcDays = (date, days) =>
  new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate() + days
    )
  )

const daysInUtcMonth = (year, monthIndex) =>
  new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate()

/**
 * Clamps to the last day of the target month, so 31 August plus six months is
 * 28 February.
 * @param {Date} date
 * @param {number} months - May be negative.
 * @returns {Date} Midnight UTC in the target month.
 */
export const addUtcMonths = (date, months) => {
  const firstOfTarget = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1)
  )
  const year = firstOfTarget.getUTCFullYear()
  const monthIndex = firstOfTarget.getUTCMonth()
  const day = Math.min(date.getUTCDate(), daysInUtcMonth(year, monthIndex))
  return new Date(Date.UTC(year, monthIndex, day))
}

/**
 * @param {string} text
 * @returns {boolean} True when the text is a day, month and four-digit year
 * separated by slashes, whether or not they name a real date.
 */
export const isDateTextShape = (text) => DATE_TEXT_SHAPE.test(text)

/**
 * @param {string} raw - A `d/m/yyyy` or `dd/mm/yyyy` value, four-digit year.
 * @returns {Date|null} Midnight UTC, or null when the value is not a real date.
 */
export const parseDateText = (raw) => {
  const text = String(raw ?? '').trim()
  if (!isDateTextShape(text)) {
    return null
  }
  const parsed = parse(text, DATE_TEXT_FORMAT, new Date())
  return isValid(parsed)
    ? new Date(
        Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate())
      )
    : null
}

/**
 * @param {Date} date
 * @returns {string} `d/m/yyyy`, no leading zeros.
 */
export const formatDateText = (date) =>
  `${date.getUTCDate()}/${date.getUTCMonth() + 1}/${date.getUTCFullYear()}`

/**
 * @param {{day?: number|string, month?: number|string, year?: number|string}} [parts]
 * @returns {string|undefined} The `YYYY-MM-DD` text built from the parts, or
 * undefined when any part is blank.
 */
export const isoDateFromDateParts = (parts) => {
  const { day, month, year } = parts ?? {}
  const [dd, mm, yyyy] = [day, month, year].map((part) =>
    String(part ?? '').trim()
  )
  if (dd === '' || mm === '' || yyyy === '') {
    return undefined
  }
  return `${yyyy.padStart(YEAR_DIGITS, '0')}-${mm.padStart(
    MONTH_DIGITS,
    '0'
  )}-${dd.padStart(DAY_DIGITS, '0')}`
}

const DISPLAY_DATE_FORMAT = 'd MMM yyyy'
const LONG_DATE_FORMAT = 'd MMMM yyyy'

const formatUtcComponents = (date, pattern = DISPLAY_DATE_FORMAT) =>
  format(
    new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
    pattern
  )

/**
 * @param {Date} date
 * @returns {string} The calendar day the date's UTC components name, as
 * `d MMM yyyy`, e.g. `21 Jul 2026` for the calendar date `2026-07-21`.
 */
export const formatCalendarDate = (date) => formatUtcComponents(date)

/**
 * @param {Date} date
 * @returns {string} The day the instant falls on in the service time zone, as
 * `d MMM yyyy`, discarding the time: `11 Sep 2026` for
 * `2026-09-10T23:35:39.455Z`.
 */
export const formatMomentAsDay = (date) =>
  formatUtcComponents(startOfDayInZone(date, SERVICE_TIME_ZONE))

/**
 * Like {@link formatMomentAsDay}, with the month written out in full.
 * @param {Date} date
 * @returns {string} e.g. `11 September 2026` for `2026-09-10T23:35:39.455Z`.
 */
export const formatMomentAsLongDay = (date) =>
  formatUtcComponents(
    startOfDayInZone(date, SERVICE_TIME_ZONE),
    LONG_DATE_FORMAT
  )
