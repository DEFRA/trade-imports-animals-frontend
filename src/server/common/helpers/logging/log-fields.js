import { hasLogValue, namedValuesText } from './named-values-text.js'

const fieldsWithLogValues = (fields) =>
  Object.fromEntries(
    Object.entries(fields).filter(([, value]) => hasLogValue(value))
  )

const nestedUnlessEmpty = (key, fields) => {
  const withValues = fieldsWithLogValues(fields)
  return Object.keys(withValues).length === 0 ? {} : { [key]: withValues }
}

export const eventFields = ({ journeyId, reason } = {}) =>
  nestedUnlessEmpty('event', { reference: journeyId, reason })

export const tenantFields = ({ organisationId, ...values } = {}) =>
  nestedUnlessEmpty('tenant', {
    id: organisationId,
    message: namedValuesText(values)
  })

export const userFields = ({ userId } = {}) =>
  nestedUnlessEmpty('user', { id: userId })

export const responseStatusFields = (statusCode) =>
  Number.isInteger(statusCode)
    ? { http: { response: { status_code: statusCode } } }
    : {}

export const mergeLineFields = (baseFields, winningFields) => {
  const NESTED_KEYS_JOINED_ONE_LEVEL_DEEP = ['http', 'url']
  const merged = { ...baseFields, ...winningFields }
  for (const key of NESTED_KEYS_JOINED_ONE_LEVEL_DEEP) {
    if (baseFields[key] && winningFields[key]) {
      merged[key] = { ...baseFields[key], ...winningFields[key] }
    }
  }
  return merged
}
