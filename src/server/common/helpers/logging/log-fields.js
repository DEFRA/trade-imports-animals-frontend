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

export const uploadFields = ({ uploadId, uploadStatus } = {}) =>
  nestedUnlessEmpty('cdp-uploader', { uploadId, uploadStatus })

export const responseStatusFields = (statusCode, responseTime) =>
  Number.isInteger(statusCode)
    ? {
        http: {
          response: definedOnly({
            status_code: statusCode,
            response_time: responseTime
          })
        }
      }
    : {}
