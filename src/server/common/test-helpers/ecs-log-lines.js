import { afterEach, beforeEach, expect } from 'vitest'

import { config } from '../../../config/config.js'
import {
  createLogger,
  createLoggerWriting,
  writeLogsTo
} from '../helpers/logging/logger.js'
import { messageNaming } from '../helpers/logging/message-naming.js'

/**
 * Matches the fields the ECS format writes on every line, whatever the code
 * logs: spread it into an expected line to compare the rest exactly.
 */
export const ECS_PLATFORM_FIELDS = {
  '@timestamp': expect.any(String),
  'ecs.version': expect.any(String),
  'event.dataset': expect.any(String),
  'host.hostname': expect.any(String),
  'process.pid': expect.any(Number),
  'service.name': expect.any(String)
}

/**
 * The request method and id that every line written through `request.logger`
 * carries beside `url.path`. Spread it into an expected line.
 *
 * @param {string} [method] - the request's method, in capitals
 */
export const ecsRequestFields = (method = 'GET') => ({
  'http.request.method': method,
  'http.request.id': expect.stringMatching(/^\d+:/)
})

/** The ECS `error` an `Error` with `message` is written as. */
export const ecsError = (message) => ({
  type: 'Error',
  message,
  stack_trace: expect.stringContaining(`Error: ${message}\n`)
})

const CDP_LOG_FIELD_TYPES = {
  '@timestamp': 'string',
  'ecs.version': 'string',
  'event.dataset': 'string',
  'host.hostname': 'string',
  'process.pid': 'integer',
  'service.name': 'string',
  'service.version': 'string',
  'log.level': 'string',
  'log.logger': 'string',
  message: 'string',
  'trace.id': 'string',
  'span.id': 'string',
  'transaction.id': 'string',
  'event.action': 'string',
  'event.category': 'string',
  'event.duration': 'integer',
  'event.kind': 'string',
  'event.outcome': 'string',
  'event.reason': 'string',
  'event.reference': 'string',
  'event.type': 'string',
  'error.code': 'string',
  'error.id': 'string',
  'error.message': 'string',
  'error.stack_trace': 'string',
  'error.type': 'string',
  'http.request.id': 'string',
  'http.request.method': 'string',
  'http.response.status_code': 'integer',
  'http.response.response_time': 'integer',
  'url.domain': 'string',
  'url.full': 'string',
  'url.path': 'string',
  'url.port': 'integer',
  'url.query': 'string',
  'user.id': 'string',
  'server.address': 'string',
  'cdp-uploader.fileId': 'string',
  'cdp-uploader.fileIds': 'string',
  'cdp-uploader.uploadId': 'string',
  'cdp-uploader.uploadStatus': 'string'
}

const leafEntriesOf = (value, path = []) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? Object.entries(value).flatMap(([key, child]) =>
        leafEntriesOf(child, [...path, key])
      )
    : [[path.join('.'), value]]

const leafTypeOf = (value) => {
  if (Number.isInteger(value)) {
    return 'integer'
  }
  return Array.isArray(value) ? 'array' : typeof value
}

const offSchemaFieldsOf = (line) =>
  leafEntriesOf(line)
    .filter(([path, value]) => CDP_LOG_FIELD_TYPES[path] !== leafTypeOf(value))
    .map(([path]) => path)

const expectOnCdpSchema = (line) => {
  expect
    .soft(
      offSchemaFieldsOf(line),
      `fields off CDP's schema on "${line.message}"`
    )
    .toEqual([])
}

const parsedOnCdpSchema = (text) => {
  const line = JSON.parse(text)
  expectOnCdpSchema(line)
  return line
}

/**
 * A logger built by the service's logger module that keeps each line it
 * writes, at debug and above, parsed in `entries`, in the order written. A
 * line holding a field CDP's logging schema does not allow, or a value of the
 * wrong type for it, fails the running test.
 *
 * @param {object} [options]
 * @param {(line: object) => void} [options.onLine] - called with each parsed
 *   line as it is written
 * @returns {import('pino').Logger & { entries: object[] }} the logger
 */
export const recordingLogger = ({ onLine = () => {} } = {}) => {
  const entries = []
  const logger = createLoggerWriting(
    (text) => {
      const line = parsedOnCdpSchema(text)
      entries.push(line)
      onLine(line)
    },
    { enabled: true, level: 'debug' }
  )
  return Object.assign(logger, { entries })
}

/** The whole ECS line for `message` at `level`, with `fields` as written. */
export const ecsLine = ({ level, message, fields = {} }) => ({
  ...ECS_PLATFORM_FIELDS,
  'log.level': level,
  message,
  ...fields
})

/**
 * The warn line written when the backend refuses a request: its message names
 * each of `namedIds` as `<name> <id>`, and its error is a `BackendRequestError`
 * whose fields `error` sets. Any other field, such as `event`, is added as given.
 *
 * @param {object} line
 * @param {Record<string, string>} [line.namedIds] the ids the message names
 * @param {object} line.error the error fields, such as `message` and `code`
 * @returns {object} the expected line
 */
export const backendRefusalLine = ({ namedIds = {}, error, ...fields }) =>
  ecsLine({
    level: 'warn',
    message: messageNaming('Backend refused request', namedIds),
    fields: {
      ...fields,
      error: {
        type: 'BackendRequestError',
        stack_trace: expect.stringMatching(/^BackendRequestError: /),
        ...error
      }
    }
  })

/**
 * Keeps, parsed, every line the module logger and its child loggers write at
 * the configured log level during each test of the enclosing `describe`, in
 * place of the logger's output. Needs `LOG_FORMAT` `ecs`. Puts back the logger's
 * level and output afterwards. A line holding a field CDP's logging schema does
 * not allow, or a value of the wrong type for it, fails the running test.
 *
 * @returns {{
 *   lines: () => object[],
 *   linesWithMessage: (message: string) => object[],
 *   linesAtLevel: (level: string) => object[],
 *   levelledMessages: () => Array<{ level: string, message: string }>,
 *   linesBesideExternalCalls: () => object[],
 *   externalCallLines: () => object[],
 *   externalCallLine: (action: string) => object | undefined,
 *   onlyExternalCallLine: () => object
 * }} readers of the parsed lines, each in the order written: every line; those
 *   with the given message; those at the given `log.level`; every line as its
 *   `{ level, message }`; every line but the external-call ones; only the
 *   external-call ones; the first external-call line with the given
 *   `event.action`, such as `defra-id/jwks`; and `onlyExternalCallLine`, which
 *   fails the test unless exactly one external-call line was written, and
 *   returns it
 */
export const recordEcsLogLines = () => {
  const logger = createLogger()
  const lines = []
  let levelBefore
  let restoreOutput

  beforeEach(() => {
    lines.length = 0
    levelBefore = logger.level
    logger.level = config.get('log.level')
    restoreOutput = writeLogsTo({
      write: (text) => {
        lines.push(parsedOnCdpSchema(text))
      }
    })
  })

  afterEach(() => {
    restoreOutput()
    logger.level = levelBefore
  })

  const isExternalCallLine = (line) => line.event?.category === 'external-call'

  const linesWithMessage = (message) =>
    lines.filter((line) => line.message === message)

  const linesAtLevel = (level) =>
    lines.filter((line) => line['log.level'] === level)

  const levelledMessages = () =>
    lines.map((line) => ({ level: line['log.level'], message: line.message }))

  const linesBesideExternalCalls = () =>
    lines.filter((line) => !isExternalCallLine(line))

  const externalCallLines = () => lines.filter(isExternalCallLine)

  const externalCallLine = (action) =>
    externalCallLines().find(({ event }) => event.action === action)

  const onlyExternalCallLine = () => {
    const written = externalCallLines()
    expect(written).toHaveLength(1)
    return written[0]
  }

  return {
    lines: () => [...lines],
    linesWithMessage,
    linesAtLevel,
    levelledMessages,
    linesBesideExternalCalls,
    externalCallLines,
    externalCallLine,
    onlyExternalCallLine
  }
}
