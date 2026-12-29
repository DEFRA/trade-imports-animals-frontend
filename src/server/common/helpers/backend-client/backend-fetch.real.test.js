import { subscribe, unsubscribe } from 'node:diagnostics_channel'
import { createServer } from 'node:http'
import { createServer as createTcpServer } from 'node:net'
import { Readable } from 'node:stream'

import { backendFetch } from './backend-fetch.js'
import { listenAsRecordingProxy } from '../../test-helpers/recording-proxy.js'

const CONNECT_ERROR_CHANNEL = 'undici:client:connectError'
const LIST_NOTIFICATIONS = 'list-notifications'

const listen = async (handler) => {
  const server = createServer(handler)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return server
}

const close = (server) => new Promise((resolve) => server.close(resolve))

describe('backendFetch over a real connection', () => {
  test('sends the request and returns the backend response', async () => {
    const backend = await listen((request, response) => {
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
      await close(backend)
    }
  })

  test("returns a response body that streams the backend's bytes intact through Readable.fromWeb", async () => {
    const backend = await listen((_request, response) => {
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
      await close(backend)
    }
  })

  test('connects on the second attempt after the first is refused', async () => {
    const closed = await listen(() => {})
    const { port } = closed.address()
    await close(closed)
    const backend = createServer((request, response) => {
      response.writeHead(200, { 'content-type': 'application/json' })
      response.end(JSON.stringify({ url: request.url }))
    })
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
        secondAttemptResponse: { url: '/notifications' }
      })
    } finally {
      unsubscribe(CONNECT_ERROR_CHANNEL, listenAfterConnectError)
      await close(backend)
    }
  })
})

const listenWithoutAnswering = async () => {
  const sockets = new Set()
  const server = createTcpServer((socket) => sockets.add(socket))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const closeAll = () => {
    sockets.forEach((socket) => socket.destroy())
    return close(server)
  }
  return { port: server.address().port, closeAll }
}

const importBackendFetchWithProxy = async (proxyUrl) => {
  vi.stubEnv('HTTP_PROXY', proxyUrl)
  vi.resetModules()
  return import('./backend-fetch.js')
}

describe('backendFetch through an HTTP proxy', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  test('sends the request to the proxy and returns the backend response', async () => {
    const { proxy, proxyUrl, requestLines } = await listenAsRecordingProxy()
    const backend = await listen((request, response) => {
      response.writeHead(200, { 'content-type': 'application/json' })
      response.end(JSON.stringify({ url: request.url }))
    })
    const backendAddress = `127.0.0.1:${backend.address().port}`

    try {
      const { backendFetch: proxiedBackendFetch } =
        await importBackendFetchWithProxy(proxyUrl)
      const response = await proxiedBackendFetch(
        LIST_NOTIFICATIONS,
        `http://${backendAddress}/notifications`
      )

      expect({ body: await response.json(), requestLines }).toEqual({
        body: { url: '/notifications' },
        requestLines: [`GET http://${backendAddress}/notifications`]
      })
    } finally {
      await close(backend)
      await close(proxy)
    }
  })

  test('gives up on a proxy connection that has not opened after two seconds, twice', async () => {
    const silentProxy = await listenWithoutAnswering()

    try {
      const { backendFetch: proxiedBackendFetch } =
        await importBackendFetchWithProxy(
          `https://localhost:${silentProxy.port}`
        )
      const startedAt = performance.now()
      const error = await proxiedBackendFetch(
        LIST_NOTIFICATIONS,
        'http://backend.example.test/notifications'
      ).catch((failure) => failure)
      const elapsedMs = performance.now() - startedAt

      expect({
        code: error.cause.code,
        tookTwoTimeouts: elapsedMs >= 4000 && elapsedMs < 7000
      }).toEqual({ code: 'UND_ERR_CONNECT_TIMEOUT', tookTwoTimeouts: true })
    } finally {
      await silentProxy.closeAll()
    }
  }, 15000)
})
