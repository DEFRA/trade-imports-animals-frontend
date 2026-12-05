import { namedValuesText } from './named-values-text.js'

const definedOnly = (fields) =>
  Object.fromEntries(
    Object.entries(fields).filter(([, value]) => value != null)
  )

const nestedUnlessEmpty = (key, fields) => {
  const defined = definedOnly(fields)
  return Object.keys(defined).length === 0 ? {} : { [key]: defined }
}

export const journeyEventFields = ({ journeyId, reason } = {}) =>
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

const NESTED_KEYS_JOINED_ONE_LEVEL_DEEP = ['http', 'url']

export const mergeLineFields = (fields, otherFields) => {
  const merged = { ...fields, ...otherFields }
  for (const key of NESTED_KEYS_JOINED_ONE_LEVEL_DEEP) {
    if (fields[key] && otherFields[key]) {
      merged[key] = { ...fields[key], ...otherFields[key] }
    }
  }
  return merged
}
