import { createServer } from '../../server.js'
import { vi } from 'vitest'

import { siblingFrontendBaseUrls } from '../../../config/config.js'
import { mockOidcConfig } from '../test-helpers/mock-oidc-config.js'

vi.mock('../../../auth/get-oidc-config.js', () => ({
  getOidcConfig: vi.fn(() => Promise.resolve(mockOidcConfig))
}))

const siblingOrigins = siblingFrontendBaseUrls
  .map((baseUrl) => new URL(baseUrl).origin)
  .join(' ')

const HTML_PATH = '/test-only/html'

const expectedPolicy = [
  "base-uri 'self'",
  "connect-src 'self' wss data:",
  "default-src 'self'",
  "font-src 'self' data:",
  `form-action 'self' ${siblingOrigins}`,
  "frame-ancestors 'none'",
  "frame-src 'self' data:",
  "img-src 'self' data:",
  "manifest-src 'self'",
  "media-src 'self'",
  "object-src 'none'",
  "script-src 'self' 'sha256-GUQ5ad8JK5KmEWmROf3LZd9ge94daqNvd8xy9YS1iDw='",
  "style-src 'self'",
  "worker-src 'self'"
].join(';')

describe('#contentSecurityPolicy', () => {
  let server

  beforeAll(async () => {
    server = await createServer()
    server.route([
      {
        method: 'GET',
        path: HTML_PATH,
        options: { auth: false },
        handler: (_request, h) => h.response('<p>page</p>').type('text/html')
      },
      {
        method: 'GET',
        path: '/test-only/css',
        options: { auth: false },
        handler: (_request, h) => h.response('p {}').type('text/css')
      }
    ])
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  test('sets the whole policy on a response with no content type yet', async () => {
    const response = await server.inject({ method: 'GET', url: '/health' })

    expect(response.headers['content-security-policy']).toBe(expectedPolicy)
  })

  test('sets the whole policy on an HTML response', async () => {
    const response = await server.inject({
      method: 'GET',
      url: HTML_PATH
    })

    expect(response.headers['content-security-policy']).toBe(expectedPolicy)
  })

  test('sets no policy on a response that is not HTML', async () => {
    const response = await server.inject({
      method: 'GET',
      url: '/test-only/css'
    })

    expect(Object.keys(response.headers)).not.toContain(
      'content-security-policy'
    )
  })

  test('sets no policy on an OPTIONS request', async () => {
    const response = await server.inject({
      method: 'OPTIONS',
      url: HTML_PATH
    })

    expect(Object.keys(response.headers)).not.toContain(
      'content-security-policy'
    )
  })
})
