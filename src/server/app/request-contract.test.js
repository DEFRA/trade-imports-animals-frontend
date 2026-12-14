import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest'

import { config } from '../../config/config.js'

import nock from 'nock'

import {
  defraIdDiscoveryDocument,
  defraIdDiscoveryUrl
} from '../common/test-helpers/defra-id-network.js'
import { VIEW_MODEL_HEADER } from '../common/helpers/view-model-read.js'
import {
  documentOf,
  trimmedTextOf
} from '../common/test-helpers/document-of.js'
import { copy as sharedEn } from './shared/copy.en.js'
import { cookieHeaderOf, cookieNamed } from '../common/test-helpers/cookies.js'
import { restoreConfigAfterEach } from '../common/test-helpers/restore-config-after-each.js'
import { startStubModeServer } from '../common/test-helpers/stub-mode-server.js'
import { TRAIL_PARAMETER } from './shared/trail.js'
import { SET_BASE } from './sets/live-animals/set.js'
import { copy as dashboardCopy } from './sets/live-animals/journeys/linear/features/dashboard/copy/copy.en.js'

const SIGN_IN_PATH = '/auth/stub-sign-in'
const FIRST_PAGE_SLUG = 'origin'
const FIRST_PAGE_ANSWER = {
  countryOfOrigin: 'FR',
  regionOfOriginCodeRequirement: 'no'
}
const NEXT_PAGE_SLUG = 'commodities'

const formBodyOf = (fields) => new URLSearchParams(fields).toString()

const hiddenValueOf = (payload, name) =>
  new RegExp(`<input type="hidden" name="${name}" value="([^"]*)"`).exec(
    payload
  )?.[1]

describe('the requests a proxy in front of the frontend relies on', () => {
  restoreConfigAfterEach(['csrf.enabled'])

  let stub

  const signIn = async () => {
    const response = await stub.server.inject({ url: SIGN_IN_PATH })
    return cookieHeaderOf(response)
  }

  const createNotification = async (cookie) => {
    const created = await stub.server.inject({
      method: 'POST',
      url: `${SET_BASE}/notifications`,
      headers: { cookie }
    })
    return created.headers.location
  }

  const startedPage = async (cookie) =>
    (await createNotification(cookie)).split('?')[0]

  const submit = (url, cookie, fields) =>
    stub.server.inject({
      method: 'POST',
      url,
      headers: {
        cookie,
        'content-type': 'application/x-www-form-urlencoded'
      },
      payload: formBodyOf(fields)
    })

  beforeAll(async () => {
    stub = await startStubModeServer()
  })

  afterAll(async () => {
    await stub.stop()
  })

  it('serves its set under one base path, with the dashboard at that path', async () => {
    const cookie = await signIn()

    const dashboard = await stub.server.inject({
      url: SET_BASE,
      headers: { cookie }
    })

    expect(dashboard.statusCode).toBe(200)
    expect(dashboard.payload).toContain(
      `<h2 class="govuk-heading-m">${dashboardCopy.notificationsHeading}</h2>`
    )
  })

  it('sends a request with no session at the set base to sign in', async () => {
    const response = await stub.server.inject({ url: SET_BASE })

    expect(response.statusCode).toBe(302)
    expect(response.headers.location).toBe(
      `/auth/sign-in?redirect=${encodeURIComponent(SET_BASE)}`
    )
  })

  it('creates a notification at a page under the set base and the journey id', async () => {
    const location = await createNotification(await signIn())

    expect(location).toMatch(
      new RegExp(
        `^${SET_BASE}/notifications/[^/]+/${FIRST_PAGE_SLUG}\\?${TRAIL_PARAMETER}=dashboard$`
      )
    )
  })

  it('sets the crumb cookie, renders the crumb in a hidden field, refuses a post without it and accepts one with it', async () => {
    const cookie = await signIn()
    const pageUrl = await startedPage(cookie)
    config.set('csrf.enabled', true)

    const page = await stub.server.inject({
      url: pageUrl,
      headers: { cookie }
    })
    const crumb = hiddenValueOf(page.payload, 'crumb')
    const pageCookie = `${cookie}; ${cookieHeaderOf(page)}`
    const concurrencyToken = hiddenValueOf(page.payload, 'concurrencyToken')
    const refused = await submit(pageUrl, pageCookie, {
      ...FIRST_PAGE_ANSWER,
      concurrencyToken
    })
    const accepted = await submit(pageUrl, pageCookie, {
      ...FIRST_PAGE_ANSWER,
      concurrencyToken,
      crumb
    })

    expect(cookieNamed(page, 'crumb')).toBeDefined()
    expect(crumb).toBe(cookieNamed(page, 'crumb').split(';')[0].split('=')[1])
    expect(refused.statusCode).toBe(403)
    expect(accepted.statusCode).toBe(302)
  })

  it('renders a hidden concurrency token in a form page and saves when it is posted back', async () => {
    const cookie = await signIn()
    const pageUrl = await startedPage(cookie)

    const page = await stub.server.inject({
      url: pageUrl,
      headers: { cookie }
    })
    const concurrencyToken = hiddenValueOf(page.payload, 'concurrencyToken')
    const saved = await submit(pageUrl, cookie, {
      ...FIRST_PAGE_ANSWER,
      concurrencyToken
    })

    expect(concurrencyToken).toMatch(/\S/)
    expect(saved.statusCode).toBe(302)
    expect(saved.headers.location).toBe(
      `${pageUrl.replace(FIRST_PAGE_SLUG, NEXT_PAGE_SLUG)}?${TRAIL_PARAMETER}=${FIRST_PAGE_SLUG}`
    )
  })

  it('carries the trail parameter of a save request into its redirect', async () => {
    const cookie = await signIn()
    const pageUrl = await startedPage(cookie)
    const page = await stub.server.inject({
      url: pageUrl,
      headers: { cookie }
    })

    const saved = await submit(
      `${pageUrl}?${TRAIL_PARAMETER}=dashboard`,
      cookie,
      {
        ...FIRST_PAGE_ANSWER,
        concurrencyToken: hiddenValueOf(page.payload, 'concurrencyToken')
      }
    )

    expect(saved.headers.location).toBe(
      `${pageUrl.replace(FIRST_PAGE_SLUG, NEXT_PAGE_SLUG)}?${TRAIL_PARAMETER}=dashboard%2C${FIRST_PAGE_SLUG}`
    )
  })

  it('signs in with a stub redirect to the root path and sets the session cookie', async () => {
    const response = await stub.server.inject({ url: SIGN_IN_PATH })

    expect(response.statusCode).toBe(302)
    expect(response.headers.location).toBe('/')
    expect(cookieNamed(response, config.get('auth.cookieName'))).toBeDefined()
  })

  it('signs in with a stub redirect to the relative path it was given', async () => {
    const requestedPath = `${SET_BASE}/notifications`
    const response = await stub.server.inject({
      url: `${SIGN_IN_PATH}?redirect=${encodeURIComponent(requestedPath)}`
    })

    expect(response.headers.location).toBe(requestedPath)
  })

  it('answers /health at the root', async () => {
    const health = await stub.server.inject({ url: '/health' })

    expect(health.statusCode).toBe(200)
    expect(health.result).toEqual({ message: 'success' })
  })

  it('serves a built asset from /public at the root', async () => {
    const dashboard = await stub.server.inject({
      url: SET_BASE,
      headers: { cookie: await signIn() }
    })
    const assetPath = /href="(\/public\/[^"]+\.css)"/.exec(dashboard.payload)[1]

    const asset = await stub.server.inject({ url: assetPath })

    expect(asset.statusCode).toBe(200)
    expect(asset.headers['content-type']).toContain('text/css')
  })

  it('answers a page as its view context in JSON to a view-model request, and as HTML without one', async () => {
    const cookie = await signIn()
    const pageUrl = await startedPage(cookie)

    const viewModel = await stub.server.inject({
      url: pageUrl,
      headers: { cookie, [VIEW_MODEL_HEADER]: '1' }
    })
    const page = await stub.server.inject({
      url: pageUrl,
      headers: { cookie }
    })

    expect(viewModel.statusCode).toBe(200)
    expect(viewModel.headers['content-type']).toContain('application/json')
    expect(page.headers['content-type']).toContain('text/html')
    expect(JSON.parse(viewModel.payload).copy.title).toBe(
      trimmedTextOf(documentOf(page.payload).querySelector('h1'))
    )
  })

  it('registers the /auth routes at the root, outside the set base', () => {
    const authPaths = stub.server
      .table()
      .map((route) => route.path)
      .filter((routePath) => routePath.includes('/auth/'))

    expect(authPaths).toContain(SIGN_IN_PATH)
    expect(
      authPaths.filter((routePath) => !routePath.startsWith('/auth/'))
    ).toEqual([])
  })
})

describe('the view-model read in a production server', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('STUB_MODE', 'true')
    vi.stubEnv('SESSION_CACHE_ENGINE', 'memory')
    vi.stubEnv('ENABLE_SECURE_CONTEXT', 'false')
    vi.stubEnv('DEFRA_ID_OIDC_CONFIGURATION_URL', defraIdDiscoveryUrl)
    nock(new URL(defraIdDiscoveryUrl).origin)
      .persist()
      .get(new URL(defraIdDiscoveryUrl).pathname)
      .reply(200, defraIdDiscoveryDocument)
  })

  afterEach(() => {
    nock.cleanAll()
    vi.unstubAllEnvs()
  })

  it('answers a view-model request with the rendered page, not its view context', async () => {
    const { createServer } = await import('../server.js')
    const server = await createServer()
    try {
      await server.initialize()

      const response = await server.inject({
        url: '/auth/sign-in-oidc?code=unused&state=unmatched&refresh=1',
        headers: { [VIEW_MODEL_HEADER]: '1' }
      })

      expect(response.statusCode).toBe(200)
      expect(response.headers['content-type']).toContain('text/html')
      expect(response.payload).toContain(sharedEn.unauthorised.heading)
    } finally {
      await server.stop({ timeout: 0 })
    }
  })
})
