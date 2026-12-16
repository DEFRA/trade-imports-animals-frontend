import { namedValuesText } from './named-values-text.js'

const definedOnly = (fields) =>
  Object.fromEntries(
    Object.entries(fields).filter(([, value]) => value != null)
  )

const nestedUnlessEmpty = (key, fields) => {
  const defined = definedOnly(fields)
  return Object.keys(defined).length === 0 ? {} : { [key]: defined }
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
