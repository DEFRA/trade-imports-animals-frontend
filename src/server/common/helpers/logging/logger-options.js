import { ecsFormat } from '@elastic/ecs-pino-format'
import { getTraceId } from '@defra/hapi-tracing'
import { pino, stdSerializers } from 'pino'

import { mergeLineFields, responseStatusFields } from './log-fields.js'
import { hasLogValue } from './named-values-text.js'
import { requestLogFieldsOf } from './request-log-fields.js'
import { config } from '../../../../config/config.js'

const logConfig = config.get('log')

const requestScopeMixin = (_line, _level, logger) => {
  const traceId = getTraceId()
  return {
    ...(traceId ? { trace: { id: traceId } } : {}),
    ...requestLogFieldsOf(logger)
  }
}

const mixinMergeStrategy = (lineFields, mixinFields) =>
  mergeLineFields(mixinFields, lineFields)

const errorFieldsOf = (err, ecsError) => {
  const code = err.code ?? err.cause?.code
  return {
    ...ecsError,
    stack_trace: stdSerializers.err(err).stack,
    ...(hasLogValue(code) ? { code: String(code) } : {})
  }
}

const withErrorFields = ({ err: _err, ...ecsFields }, err) => {
  if (err instanceof Error) {
    return { ...ecsFields, error: errorFieldsOf(err, ecsFields.error) }
  }
  const message = typeof err === 'string' ? err : JSON.stringify(err)
  return { ...ecsFields, error: { message } }
}

const ecsOptions = () => {
  const options = ecsFormat({
    serviceVersion: config.get('serviceVersion'),
    serviceName: config.get('serviceName')
  })
  const formatEcsFields = options.formatters.log
  const formatFields = ({ res, tags: _tags, ...fields }) => {
    const ecsFields = mergeLineFields(
      formatEcsFields(fields),
      responseStatusFields(res?.statusCode)
    )
    return fields.err === undefined
      ? ecsFields
      : withErrorFields(ecsFields, fields.err)
  }
  return {
    ...options,
    formatters: { ...options.formatters, log: formatFields }
  }
}

const outputForFormat = {
  ecs: {
    options: ecsOptions,
    destination: () => pino.destination(1)
  },
  'pino-pretty': {
    options: () => ({}),
    destination: () => pino.transport({ target: 'pino-pretty' })
  }
}

const logOutput = outputForFormat[logConfig.format]

export const loggerOptions = {
  enabled: logConfig.enabled,
  redact: {
    paths: logConfig.redact,
    remove: true
  },
  level: logConfig.level,
  ...logOutput.options(),
  mixin: requestScopeMixin,
  mixinMergeStrategy,
  nesting: true
}

export const logDestination = logOutput.destination()
