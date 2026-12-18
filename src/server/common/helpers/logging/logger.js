import { pino } from 'pino'

import { logDestination, loggerOptions } from './logger-options.js'

const logger = pino(loggerOptions, logDestination)

function createLogger() {
  return logger
}

export { createLogger }
