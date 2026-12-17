import { afterEach, describe, expect, test, vi } from 'vitest'

import {
  ecsError,
  ecsLine,
  recordLogsWrittenTo
} from './server/common/test-helpers/ecs-log-lines.js'

const startServerMock = vi.hoisted(() => vi.fn())

vi.mock('./server/common/helpers/start-server.js', () => ({
  startServer: startServerMock
}))

const boot = async (beforeImport = async () => {}) => {
  const listenersBefore = process.listeners('unhandledRejection')
  vi.resetModules()
  await beforeImport()
  await import('./index.js')
  return process
    .listeners('unhandledRejection')
    .find((listener) => !listenersBefore.includes(listener))
}

const recordLoggedLines = async (lines) => {
  const { config } = await import('./config/config.js')
  config.set('log.enabled', true)
  const { logDestination } =
    await import('./server/common/helpers/logging/logger-options.js')
  recordLogsWrittenTo(logDestination, lines)
}

describe('entry point', () => {
  const originalExitCode = process.exitCode
  let onUnhandledRejection

  afterEach(() => {
    process.off('unhandledRejection', onUnhandledRejection)
    process.exitCode = originalExitCode
    vi.restoreAllMocks()
  })

  test('exits with code 1 when the server fails to start', async () => {
    const exit = vi.spyOn(process, 'exit').mockImplementation(() => {})
    startServerMock.mockRejectedValue(
      new Error('Could not reach the OIDC provider')
    )

    onUnhandledRejection = await boot()

    expect(exit).toHaveBeenCalledWith(1)
  })

  test('logs a start failure already logged where it was raised without its error', async () => {
    vi.spyOn(process, 'exit').mockImplementation(() => {})
    const lines = []

    onUnhandledRejection = await boot(async () => {
      await recordLoggedLines(lines)
      const { markErrorLogged } =
        await import('./server/common/helpers/logging/logged-error.js')
      startServerMock.mockRejectedValue(
        markErrorLogged(new Error('OIDC discovery failed'))
      )
    })

    expect(
      lines.filter(({ message }) => message === 'Server failed to start')
    ).toEqual([ecsLine({ level: 'error', message: 'Server failed to start' })])
  })

  test('logs a start failure not yet logged with its error', async () => {
    vi.spyOn(process, 'exit').mockImplementation(() => {})
    const lines = []
    const startFailure = new Error('Could not reach the OIDC provider')
    startServerMock.mockRejectedValue(startFailure)

    onUnhandledRejection = await boot(() => recordLoggedLines(lines))

    expect(
      lines.filter(({ message }) => message === 'Server failed to start')
    ).toEqual([
      ecsLine({
        level: 'error',
        message: 'Server failed to start',
        fields: { error: ecsError(startFailure) }
      })
    ])
  })

  test('marks the process as failed on an unhandled rejection', async () => {
    startServerMock.mockResolvedValue(undefined)

    onUnhandledRejection = await boot()
    onUnhandledRejection(new Error('boom'))

    expect(process.exitCode).toBe(1)
  })
})
