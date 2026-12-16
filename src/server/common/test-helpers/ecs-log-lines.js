import { createPipeline } from '@defra/cdp-log-pipeline'
import { pino } from 'pino'
import { afterEach, beforeAll, beforeEach, expect, vi } from 'vitest'

import { config } from '../../../config/config.js'
import { BACKEND_REFUSAL_LOG_MESSAGE } from '../../app/services/persistence/records/real/http/send.js'
import { createLogger } from '../helpers/logging/logger.js'
import {
  logDestination,
  loggerOptions
} from '../helpers/logging/logger-options.js'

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
 * The `http.request` that every line written through `request.logger` carries
 * beside `url.path`.
 *
 * @param {string} [method] - the request's method, in capitals
 */
export const ecsHttpRequest = (method = 'GET') => ({
  method,
  id: expect.stringMatching(/^\d+:/)
})

/**
 * The `http` object of a line written through `request.logger` that carries no
 * response. Spread it into an expected line.
 *
 * @param {string} [method] - the request's method, in capitals
 */
export const ecsRequestFields = (method = 'GET') => ({
  http: { request: ecsHttpRequest(method) }
})

/** The ECS `error` that `err` is written as. */
export const ecsError = (err) => ({
  type: err.name,
  message: err.message,
  ...(err.code === undefined ? {} : { code: err.code }),
  stack_trace: expect.stringMatching(new RegExp(`^${err.name}: `))
})

const cdpLogPipeline = createPipeline({
  serviceName: config.get('serviceName'),
  serviceVersion: config.get('serviceVersion')
})

const topLevelKeysOf = (text) => {
  const JSON_TOKENS = /"(?:[^"\\]|\\["\\/bfnrt]|\\u[0-9a-fA-F]{4})*"|[{}[\]:]/g
  const OPENERS = new Set(['{', '['])
  const CLOSERS = new Set(['}', ']'])
  const tokens = text.match(JSON_TOKENS) ?? []
  let depth = 0
  const keys = []
  tokens.forEach((token, index) => {
    depth += Number(OPENERS.has(token)) - Number(CLOSERS.has(token))
    const isKeyOfTopLevelObject =
      depth === 1 && !OPENERS.has(token) && tokens[index + 1] === ':'
    if (isKeyOfTopLevelObject) {
      keys.push(JSON.parse(token))
    }
  })
  return keys
}

const repeatedTopLevelKeysOf = (text) => {
  const keys = topLevelKeysOf(text)
  return keys.filter((key, index) => keys.indexOf(key) !== index)
}

/**
 * Runs one line, as written, through CDP's log pipeline.
 *
 * @param {string} text - the line
 * @returns {string[]} why CDP would not keep the line whole: it is not
 *   indexed, it is rejected, a field is dropped other than one the formatter
 *   writes and the service cannot stop, or a top-level key is repeated. Empty
 *   when CDP keeps the line whole.
 */
export const reasonsCdpWouldNotKeepTheLine = (text) => {
  const fieldsTheFormatterWritesAndTheServiceCannotStop = new Set([
    'event.dataset'
  ])
  const { outcome, errors = [], report } = cdpLogPipeline(text)
  return [
    ...(outcome === 'indexed' ? [] : [`not indexed, ${outcome}`]),
    ...errors.map((error) => `rejected, ${error}`),
    ...(report?.dropped ?? [])
      .filter(
        (path) => !fieldsTheFormatterWritesAndTheServiceCannotStop.has(path)
      )
      .map((path) => `dropped ${path}`),
    ...repeatedTopLevelKeysOf(text).map((key) => `repeated key ${key}`)
  ]
}

const expectCdpKeepsLine = (text) => {
  expect
    .soft(
      reasonsCdpWouldNotKeepTheLine(text),
      `what CDP would not keep of "${JSON.parse(text).message}"`
    )
    .toEqual([])
}

const recordingStream = (lines) => ({
  write: (text) => {
    expectCdpKeepsLine(text)
    lines.push(JSON.parse(text))
  }
})

/**
 * Keeps, parsed in `lines`, every line written to `destination` in place of
 * writing it, until the returned spy is restored. A line CDP's log pipeline
 * would not keep whole fails the running test.
 *
 * @param {{ write: (text: string) => void }} destination - the stream whose write is recorded
 * @param {object[]} lines - receives each parsed line, in the order written
 * @returns {import('vitest').MockInstance} the spy; `mockRestore()` puts the
 *   destination back
 */
export const recordLogsWrittenTo = (destination, lines) =>
  vi
    .spyOn(destination, 'write')
    .mockImplementation(recordingStream(lines).write)

/**
 * A logger with the service's own ECS options that keeps each line it writes,
 * at debug and above, parsed in `entries`, in the order written. A line CDP's
 * log pipeline would not keep whole fails the running test.
 *
 * @param {object} [options]
 * @param {(line: object) => void} [options.onLine] - called with each parsed
 *   line as it is written
 * @returns {import('pino').Logger & { entries: object[] }} the logger
 */
export const recordingLogger = ({ onLine = () => {} } = {}) => {
  const entries = []
  const stream = recordingStream(entries)
  const logger = pino(
    { ...loggerOptions, enabled: true, level: 'debug' },
    {
      write: (text) => {
        stream.write(text)
        onLine(entries.at(-1))
      }
    }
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
 * The whole "External call completed" line for a call to `action`.
 *
 * @param {object} call
 * @param {string} call.level - the line's `log.level`
 * @param {string} call.action - `event.action`, such as `defra-id/jwks`
 * @param {string} call.outcome - `event.outcome`
 * @param {number} [call.duration] - `event.duration` in nanoseconds; any
 *   number when not given
 * @param {string} [call.interfaceId] - written as `interfaceId <id>` in
 *   `tenant.message` when given
 * @param {number} [call.statusCode] - `http.response.status_code`, when given
 * @param {object} [call.fields] - any other field the line carries
 * @returns {object} the expected line
 */
export const expectedExternalCallLine = ({
  level,
  action,
  outcome,
  duration = expect.any(Number),
  interfaceId,
  statusCode,
  fields = {}
}) =>
  ecsLine({
    level,
    message: 'External call completed',
    fields: {
      event: { category: 'external-call', action, outcome, duration },
      ...(statusCode === undefined
        ? {}
        : { http: { response: { status_code: statusCode } } }),
      ...(interfaceId === undefined
        ? {}
        : { tenant: { message: `interfaceId ${interfaceId}` } }),
      ...fields
    }
  })

/**
 * The warn line written when the backend refuses a request: its tenant is
 * `tenant` as given, its `http.response.status_code` is `status`, and its error
 * is a `BackendRequestError` whose fields `error` sets. Any other field, such
 * as `event`, is added as given.
 *
 * @param {object} line
 * @param {{ id?: string, message?: string }} [line.tenant] the tenant the line writes, omitted when the line has none
 * @param {number} line.status the status the backend answered with, written as `http.response.status_code`
 * @param {object} line.error the error fields, such as `message` and `code`
 * @returns {object} the expected line
 */
export const backendRefusalLine = ({ tenant, status, error, ...fields }) =>
  ecsLine({
    level: 'warn',
    message: BACKEND_REFUSAL_LOG_MESSAGE,
    fields: {
      ...(tenant && { tenant }),
      http: { response: { status_code: status } },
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
 * level and output afterwards. A line CDP's log pipeline would not keep whole
 * fails the running test.
 *
 * @param {object} [options]
 * @param {boolean} [options.resetModules] - reset the module registry before
 *   the first test and record the logger modules imported after it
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
export const recordEcsLogLines = ({ resetModules = false } = {}) => {
  let logger = createLogger()
  let destination = logDestination
  const lines = []
  let levelBefore
  let recording

  if (resetModules) {
    beforeAll(async () => {
      vi.resetModules()
      logger = (await import('../helpers/logging/logger.js')).createLogger()
      destination = (await import('../helpers/logging/logger-options.js'))
        .logDestination
    })
  }

  beforeEach(() => {
    lines.length = 0
    levelBefore = logger.level
    logger.level = config.get('log.level')
    recording = recordLogsWrittenTo(destination, lines)
  })

  afterEach(() => {
    recording.mockRestore()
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
