import { subscribe, unsubscribe } from 'node:diagnostics_channel'
import { createServer } from 'node:http'
import { Readable } from 'node:stream'

import { backendFetch } from './backend-fetch.js'
import { listenAsRecordingProxy } from '../../test-helpers/recording-proxy.js'
import {
  answerWithUrl,
  closeServer,
  listenOnFreePort,
  listenWithoutAnswering
} from '../../test-helpers/local-servers.js'

const CONNECT_ERROR_CHANNEL = 'undici:client:connectError'
const LIST_NOTIFICATIONS = 'list-notifications'
const NOTIFICATIONS_PATH = '/notifications'

describe('backendFetch over a real connection', () => {
  test('sends the request and returns the backend response', async () => {
    const backend = await listenOnFreePort((request, response) => {
      response.writeHead(200, { 'content-type': 'application/json' })
      response.end(JSON.stringify({ method: request.method, url: request.url }))
    })
    const { port } = backend.address()

    try {
      const response = await backendFetch(
        'replace-notification',
        `http://127.0.0.1:${port}/notifications/j-1`,
        { method: 'PUT', headers: { 'content-type': 'application/json' } }
      )

      expect(await response.json()).toEqual({
        method: 'PUT',
        url: '/notifications/j-1'
      })
    } finally {
      await closeServer(backend)
    }
  })

  test("returns a response body that streams the backend's bytes intact through Readable.fromWeb", async () => {
    const backend = await listenOnFreePort((_request, response) => {
      response.writeHead(200, { 'content-type': 'application/pdf' })
      response.end('%PDF-1.4 stored bytes')
    })
    const { port } = backend.address()

    try {
      const response = await backendFetch(
        'stream-document-file',
        `http://127.0.0.1:${port}/document-uploads/u-1/file`,
        { method: 'GET' }
      )
      const chunks = []
      for await (const chunk of Readable.fromWeb(response.body)) {
        chunks.push(chunk)
      }

      expect(Buffer.concat(chunks).toString('utf8')).toBe(
        '%PDF-1.4 stored bytes'
      )
    } finally {
      await closeServer(backend)
    }
  })

  test('connects on the second attempt after the first is refused', async () => {
    const closed = await listenOnFreePort(() => {})
    const { port } = closed.address()
    await closeServer(closed)
    const backend = createServer(answerWithUrl)
    const connectErrors = []
    const listenAfterConnectError = ({ error }) => {
      connectErrors.push(error.code)
      backend.listen(port, '127.0.0.1')
    }
    subscribe(CONNECT_ERROR_CHANNEL, listenAfterConnectError)

    try {
      const response = await backendFetch(
        LIST_NOTIFICATIONS,
        `http://127.0.0.1:${port}/notifications`
      )

      expect({
        connectErrors,
        secondAttemptResponse: await response.json()
      }).toEqual({
        connectErrors: ['ECONNREFUSED'],
        secondAttemptResponse: { url: NOTIFICATIONS_PATH }
      })
    } finally {
      unsubscribe(CONNECT_ERROR_CHANNEL, listenAfterConnectError)
      await closeServer(backend)
    }
  })
})

const importBackendFetchWithProxy = async (proxyUrl) => {
  vi.stubEnv('HTTP_PROXY', proxyUrl)
  vi.resetModules()
  return import('./backend-fetch.js')
}

const timeToFail = async (call) => {
  const startedAt = performance.now()
  const error = await call().catch((failure) => failure)
  return { error, elapsedMs: performance.now() - startedAt }
}

describe('backendFetch through an HTTP proxy', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  test('sends the request to the proxy and returns the backend response', async () => {
    const { proxy, proxyUrl, requestLines } = await listenAsRecordingProxy()
    const backend = await listenOnFreePort(answerWithUrl)
    const backendAddress = `127.0.0.1:${backend.address().port}`

    try {
      const { backendFetch: proxiedBackendFetch } =
        await importBackendFetchWithProxy(proxyUrl)
      const response = await proxiedBackendFetch(
        LIST_NOTIFICATIONS,
        `http://${backendAddress}/notifications`
      )

      expect({ body: await response.json(), requestLines }).toEqual({
        body: { url: NOTIFICATIONS_PATH },
        requestLines: [`GET http://${backendAddress}/notifications`]
      })
    } finally {
      await closeServer(backend)
      await closeServer(proxy)
    }
  })

  test('opens a tunnel through the proxy to an HTTPS backend', async () => {
    const { proxy, proxyUrl, requestLines } = await listenAsRecordingProxy()
    const backend = await listenOnFreePort(answerWithUrl)
    const backendAddress = `127.0.0.1:${backend.address().port}`

    try {
      const { backendFetch: proxiedBackendFetch } =
        await importBackendFetchWithProxy(proxyUrl)
      await expect(
        proxiedBackendFetch(
          LIST_NOTIFICATIONS,
          `https://${backendAddress}/notifications`
        )
      ).rejects.toThrow()

      expect(requestLines).toEqual([`CONNECT ${backendAddress}`])
    } finally {
      await closeServer(backend)
      await closeServer(proxy)
    }
  })

  test('sends nothing to a proxy that only the lower-case or HTTPS proxy variables name', async () => {
    const { proxy, proxyUrl, requestLines } = await listenAsRecordingProxy()
    const backend = await listenOnFreePort(answerWithUrl)
    const backendAddress = `127.0.0.1:${backend.address().port}`
    vi.stubEnv('http_proxy', proxyUrl)
    vi.stubEnv('HTTPS_PROXY', proxyUrl)
    vi.stubEnv('https_proxy', proxyUrl)
    vi.resetModules()

    try {
      const { backendFetch: directBackendFetch } =
        await import('./backend-fetch.js')
      const response = await directBackendFetch(
        LIST_NOTIFICATIONS,
        `http://${backendAddress}/notifications`
      )

      expect({ body: await response.json(), requestLines }).toEqual({
        body: { url: NOTIFICATIONS_PATH },
        requestLines: []
      })
    } finally {
      await closeServer(backend)
      await closeServer(proxy)
    }
  })

  test('gives up on a TLS connection to the proxy that has not opened after two seconds, twice', async () => {
    const silentProxy = await listenWithoutAnswering()

    try {
      const { backendFetch: proxiedBackendFetch } =
        await importBackendFetchWithProxy(
          `https://localhost:${silentProxy.port}`
        )
      const { error, elapsedMs } = await timeToFail(() =>
        proxiedBackendFetch(
          LIST_NOTIFICATIONS,
          'http://backend.example.test/notifications'
        )
      )

      expect({
        code: error.cause.code,
        tookTwoTimeouts: elapsedMs >= 4000 && elapsedMs < 7000
      }).toEqual({ code: 'UND_ERR_CONNECT_TIMEOUT', tookTwoTimeouts: true })
    } finally {
      await silentProxy.closeAll()
    }
  }, 15000)

  test('gives up on an HTTP proxy that never answers the CONNECT for an HTTPS backend after two seconds, twice', async () => {
    const silentProxy = await listenWithoutAnswering()

    try {
      const { backendFetch: proxiedBackendFetch } =
        await importBackendFetchWithProxy(
          `http://127.0.0.1:${silentProxy.port}`
        )
      const { error, elapsedMs } = await timeToFail(() =>
        proxiedBackendFetch(
          LIST_NOTIFICATIONS,
          'https://backend.example.test/notifications'
        )
      )

      expect({
        code: error.cause.code,
        tookTwoTimeouts: elapsedMs >= 4000 && elapsedMs < 7000
      }).toEqual({ code: 'UND_ERR_CONNECT_TIMEOUT', tookTwoTimeouts: true })
    } finally {
      await silentProxy.closeAll()
    }
  }, 20000)
})
