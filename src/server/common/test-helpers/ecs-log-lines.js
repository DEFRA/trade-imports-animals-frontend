import { createPipeline } from '@defra/cdp-log-pipeline'
import { afterEach, beforeEach, expect } from 'vitest'

import { config } from '../../../config/config.js'
import {
  createLogger,
  createLoggerWriting,
  writeLogsTo
} from '../helpers/logging/logger.js'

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

/** The ECS `error` an `Error` with `message` is written as. */
export const ecsError = (message) => ({
  type: 'Error',
  message,
  stack_trace: expect.stringContaining(`Error: ${message}\n`)
})

const FIELDS_THE_FORMATTER_WRITES_AND_THE_SERVICE_CANNOT_STOP = [
  'event.dataset'
]

const cdpLogPipeline = createPipeline({
  serviceName: config.get('serviceName'),
  serviceVersion: config.get('serviceVersion')
})

const JSON_TOKENS = /"(?:[^"\\]|\\.)*"|[{}[\]:]/g
const OPENERS = new Set(['{', '['])
const CLOSERS = new Set(['}', ']'])

const topLevelKeysOf = (text) => {
  const tokens = text.match(JSON_TOKENS)
  let depth = 0
  const keys = []
  tokens.forEach((token, index) => {
    depth += Number(OPENERS.has(token)) - Number(CLOSERS.has(token))
    const isKeyOfTopLevelObject =
      depth === 1 && !OPENERS.has(token) && tokens[index + 1] === ':'
    if (isKeyOfTopLevelObject) {
      keys.push(token)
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
  const { outcome, errors = [], report } = cdpLogPipeline(text)
  return [
    ...(outcome === 'indexed' ? [] : [`not indexed, ${outcome}`]),
    ...errors.map((error) => `rejected, ${error}`),
    ...(report?.dropped ?? [])
      .filter(
        (path) =>
          !FIELDS_THE_FORMATTER_WRITES_AND_THE_SERVICE_CANNOT_STOP.includes(
            path
          )
      )
      .map((path) => `dropped ${path}`),
    ...repeatedTopLevelKeysOf(text).map(
      (key) => `repeated key ${JSON.parse(key)}`
    )
  ]
}

const parseLine = (text) => JSON.parse(text)

const expectCdpKeepsLine = (text) => {
  expect
    .soft(
      reasonsCdpWouldNotKeepTheLine(text),
      `what CDP would not keep of "${parseLine(text).message}"`
    )
    .toEqual([])
}

/**
 * A logger built by the service's logger module that keeps each line it
 * writes, at debug and above, parsed in `entries`, in the order written. A
 * line CDP's log pipeline does not index, one that loses a field in it other
 * than `event.dataset`, or one that repeats a top-level key, fails the running
 * test.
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
      expectCdpKeepsLine(text)
      const line = parseLine(text)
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
 * The warn line written when the backend refuses a request: its tenant is
 * `tenant` as given, and its error is a `BackendRequestError` whose fields
 * `error` sets. Any other field, such as `event`, is added as given.
 *
 * @param {object} line
 * @param {{ id?: string, message?: string }} [line.tenant] the tenant the line writes, omitted when the line has none
 * @param {object} line.error the error fields, such as `message` and `code`
 * @returns {object} the expected line
 */
export const backendRefusalLine = ({ tenant, error, ...fields }) =>
  ecsLine({
    level: 'warn',
    message: 'Backend refused request',
    fields: {
      ...(tenant && { tenant }),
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
 * level and output afterwards. A line CDP's log pipeline does not index, one
 * that loses a field in it other than `event.dataset`, or one that repeats a
 * top-level key, fails the running test.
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
        expectCdpKeepsLine(text)
        lines.push(parseLine(text))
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
