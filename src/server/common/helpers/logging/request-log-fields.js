const fieldsByRequestLogger = new WeakMap()

export const recordRequestLogFields = (requestLogger, fields) => {
  fieldsByRequestLogger.set(requestLogger, fields)
}

export const requestLogFieldsOf = (logger) =>
  fieldsByRequestLogger.get(logger) ?? {}
