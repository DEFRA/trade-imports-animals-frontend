import { createLogger } from './logging/logger.js'

const shutdownSignals = ['SIGINT', 'SIGTERM']

const stopThenExit = async (server, logger) => {
  try {
    await server.stop({ timeout: 10000 })
    process.exit(0)
  } catch (error) {
    logger.error({ err: error }, 'Error during server shutdown')
    process.exit(1)
  }
}

/**
 * On SIGINT or SIGTERM, stops the server, letting requests in flight finish
 * for up to ten seconds while refusing new connections, then exits the
 * process: with 0 once stopped, or with 1 if stopping fails.
 * @satisfies {import('@hapi/hapi').Plugin}
 */
const stopOnShutdownSignals = {
  plugin: {
    name: 'stop-on-shutdown-signals',
    register(server) {
      const logger = createLogger()
      let stopping
      const onShutdownSignal = () => {
        if (stopping) {
          logger.info('Server is already in stopping phase')
          return stopping
        }
        stopping = stopThenExit(server, logger)
        return stopping
      }
      server.ext('onPreStart', () => {
        shutdownSignals.forEach((signal) =>
          process.on(signal, onShutdownSignal)
        )
      })
      server.ext('onPostStop', () => {
        shutdownSignals.forEach((signal) =>
          process.off(signal, onShutdownSignal)
        )
      })
    }
  }
}

export { stopOnShutdownSignals }
