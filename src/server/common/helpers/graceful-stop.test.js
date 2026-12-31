import hapi from '@hapi/hapi'
import { vi } from 'vitest'

import {
  ecsError,
  ecsLine,
  recordCdpCheckedLines
} from '../test-helpers/ecs-log-lines.js'
import { stopOnShutdownSignals } from './graceful-stop.js'

const startServerWithSlowRoute = async (releaseSlowRequest) => {
  const server = hapi.server({ host: '127.0.0.1', port: 0 })
  server.route({
    method: 'GET',
    path: '/slow',
    handler: async () => {
      await releaseSlowRequest
      return 'finished'
    }
  })
  await server.register(stopOnShutdownSignals)
  await server.start()
  return server
}

const openConnections = (listener) =>
  new Promise((resolve, reject) =>
    listener.getConnections((error, count) =>
      error ? reject(error) : resolve(count)
    )
  )

const shutdownSignalListenerCounts = () => ({
  SIGINT: process.listenerCount('SIGINT'),
  SIGTERM: process.listenerCount('SIGTERM')
})

const exitCalled = () => {
  let resolveExit
  const exited = new Promise((resolve) => {
    resolveExit = resolve
  })
  vi.spyOn(process, 'exit').mockImplementation((code) => resolveExit(code))
  return exited
}

describe('stopOnShutdownSignals', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  test.each(['SIGTERM', 'SIGINT'])(
    'on %s, finishes the request in flight, refuses new connections and exits with 0',
    async (signal) => {
      let releaseSlowRequest
      const slowRequestReleased = new Promise((resolve) => {
        releaseSlowRequest = resolve
      })
      const server = await startServerWithSlowRoute(slowRequestReleased)
      const exited = exitCalled()
      const inFlight = fetch(`${server.info.uri}/slow`)
      await vi.waitFor(async () =>
        expect(await openConnections(server.listener)).toBe(1)
      )

      process.emit(signal)
      await vi.waitFor(() => expect(server.listener.listening).toBe(false))
      releaseSlowRequest()
      const response = await inFlight

      expect({
        status: response.status,
        body: await response.text(),
        exitCode: await exited,
        newConnection: await fetch(`${server.info.uri}/slow`).then(
          () => 'accepted',
          (error) => error.cause.code
        )
      }).toEqual({
        status: 200,
        body: 'finished',
        exitCode: 0,
        newConnection: 'ECONNREFUSED'
      })
    }
  )
})

describe('stopOnShutdownSignals with a signal repeated while stopping', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  test('stops the server and exits once', async () => {
    const server = await startServerWithSlowRoute(Promise.resolve())
    const exited = exitCalled()

    process.emit('SIGTERM')
    process.emit('SIGTERM')
    await exited

    expect(server.listener.listening).toBe(false)
    expect(process.exit).toHaveBeenCalledTimes(1)
  })
})

describe('stopOnShutdownSignals when stopping fails', () => {
  const ecsLog = recordCdpCheckedLines()
  let server

  afterEach(async () => {
    await server.stop()
    vi.restoreAllMocks()
  })

  test('logs the error and exits with 1', async () => {
    const stopFailure = new Error('stop failed')
    server = await startServerWithSlowRoute(Promise.resolve())
    let stopHasFailed = false
    server.ext('onPreStop', () => {
      if (stopHasFailed) {
        return
      }
      stopHasFailed = true
      throw stopFailure
    })
    const exited = exitCalled()

    process.emit('SIGTERM')

    expect({
      exitCode: await exited,
      lines: ecsLog.linesAtLevel('error')
    }).toEqual({
      exitCode: 1,
      lines: [
        ecsLine({
          level: 'error',
          message: 'Error during server shutdown',
          fields: { error: ecsError(stopFailure) }
        })
      ]
    })
  })
})

describe('stopOnShutdownSignals on a server stopped another way', () => {
  test('stops listening for shutdown signals', async () => {
    const listenersBefore = shutdownSignalListenerCounts()
    const server = await startServerWithSlowRoute(Promise.resolve())
    const listenersWhileStarted = shutdownSignalListenerCounts()

    await server.stop()

    expect({
      whileStarted: listenersWhileStarted,
      afterStop: shutdownSignalListenerCounts()
    }).toEqual({
      whileStarted: {
        SIGINT: listenersBefore.SIGINT + 1,
        SIGTERM: listenersBefore.SIGTERM + 1
      },
      afterStop: listenersBefore
    })
  })
})
