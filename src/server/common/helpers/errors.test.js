import Boom from '@hapi/boom'
import { vi } from 'vitest'

import { catchAll } from './errors.js'
import { createServer } from '../../server.js'
import { statusCodes } from '../constants/status-codes.js'
import { mockOidcConfig } from '../test-helpers/mock-oidc-config.js'
import { loggedBackendRefusal, stubH } from '../../app/engine/test-support.js'
import {
  ECS_PLATFORM_FIELDS,
  ecsError,
  recordingLogger
} from '../test-helpers/ecs-log-lines.js'

vi.mock('../../../auth/get-oidc-config.js', () => ({
  getOidcConfig: vi.fn(() => Promise.resolve(mockOidcConfig))
}))

describe('#errors', () => {
  let server

  beforeAll(async () => {
    server = await createServer()
    server.route({
      method: 'GET',
      path: '/test/programming-error',
      options: { auth: false },
      handler: () => {
        throw new TypeError('programming failure')
      }
    })
    server.route({
      method: 'GET',
      path: '/test/service-unavailable',
      options: { auth: false },
      handler: () => {
        throw Boom.serverUnavailable()
      }
    })
    await server.initialize()
  })

  afterAll(async () => {
    await server.stop({ timeout: 0 })
  })

  test('Should provide expected Not Found page', async () => {
    const { result, statusCode } = await server.inject({
      method: 'GET',
      url: '/non-existent-path'
    })

    expect(result).toEqual(
      expect.stringContaining(
        'Page not found - Import notification service - GOV.UK'
      )
    )
    expect(statusCode).toBe(statusCodes.notFound)
  })

  test('Should render an unexpected programming error in the shared layout without the recoverable banner', async () => {
    const { result, statusCode } = await server.inject({
      method: 'GET',
      url: '/test/programming-error'
    })

    expect(statusCode).toBe(statusCodes.internalServerError)
    expect(result).toEqual(
      expect.stringContaining(
        'Something went wrong - Import notification service - GOV.UK'
      )
    )
    expect(result).toEqual(expect.stringContaining('>500</h1>'))
    expect(result).not.toEqual(
      expect.stringContaining('Try again in a few minutes.')
    )
  })

  test('Should serve the shared error page as a 503 when a service behind the page is unavailable', async () => {
    const { result, statusCode } = await server.inject({
      method: 'GET',
      url: '/test/service-unavailable'
    })

    expect(statusCode).toBe(statusCodes.serviceUnavailable)
    expect(result).toEqual(
      expect.stringContaining(
        'Something went wrong - Import notification service - GOV.UK'
      )
    )
    expect(result).toEqual(expect.stringContaining('>503</h1>'))
  })
})

describe('#catchAll', () => {
  const REQUEST_FAILED_MESSAGE = 'Request failed'
  const boomRequest = (response, params = {}) => ({
    response,
    params,
    logger: recordingLogger()
  })
  const mockRequest = (statusCode) =>
    boomRequest(Boom.boomify(new Error('Page failed'), { statusCode }))
  const requestFailedLine = (statusCode, fields = {}) => ({
    ...ECS_PLATFORM_FIELDS,
    'log.level': 'error',
    message: REQUEST_FAILED_MESSAGE,
    http: { response: { status_code: statusCode } },
    ...fields
  })
  const renderedBy = (request) => {
    const h = stubH(request)
    catchAll(request, h)
    return h.captured.view
  }

  test.each([
    [statusCodes.notFound, 'Page not found'],
    [statusCodes.forbidden, 'Forbidden'],
    [statusCodes.unauthorized, 'You need to sign in to view this page'],
    [statusCodes.badRequest, 'There is a problem with your request'],
    [statusCodes.imATeapot, 'Something went wrong']
  ])(
    'Should provide the error page for status %i without logging',
    (statusCode, pageTitle) => {
      const request = mockRequest(statusCode)

      const rendered = renderedBy(request)

      expect(request.logger.entries).toEqual([])
      expect(rendered).toEqual(
        expect.objectContaining({
          view: 'shared/error',
          statusCode,
          context: expect.objectContaining({
            pageTitle,
            heading: statusCode,
            message: pageTitle,
            recoverableError: false
          })
        })
      )
    }
  )

  test('Should provide expected "Something went wrong" page and log the error with its status for internalServerError', () => {
    const request = mockRequest(statusCodes.internalServerError)

    const rendered = renderedBy(request)

    expect(request.logger.entries).toEqual([
      requestFailedLine(statusCodes.internalServerError, {
        error: ecsError('Page failed')
      })
    ])
    expect(rendered).toEqual(
      expect.objectContaining({
        view: 'shared/error',
        statusCode: statusCodes.internalServerError,
        context: expect.objectContaining({
          pageTitle: 'Something went wrong',
          heading: statusCodes.internalServerError
        })
      })
    )
  })

  test('Should log the cause and dataset a server error carries in place of the error itself', () => {
    const cause = new Error('connect ECONNREFUSED')
    const request = mockRequest(statusCodes.serviceUnavailable)
    request.response.data = { dataset: 'countries', cause }

    renderedBy(request)

    expect(request.logger.entries).toEqual([
      requestFailedLine(statusCodes.serviceUnavailable, {
        message: `${REQUEST_FAILED_MESSAGE} for dataset countries`,
        error: ecsError('connect ECONNREFUSED')
      })
    ])
  })

  test('Should log a refusal already logged where it was raised with the page status, the journey id and no error', () => {
    const request = boomRequest(
      Boom.boomify(loggedBackendRefusal('submit-notification')),
      { journeyId: 'journey-1' }
    )

    renderedBy(request)

    expect(request.logger.entries).toEqual([
      requestFailedLine(statusCodes.internalServerError, {
        event: { reference: 'journey-1' }
      })
    ])
  })

  test('Should leave non-Boom responses untouched', () => {
    const request = {
      response: { statusCode: 302 },
      logger: recordingLogger()
    }
    const h = { ...stubH(request), continue: Symbol('continue') }

    const result = catchAll(request, h)

    expect(result).toBe(h.continue)
    expect(h.captured.view).toBeUndefined()
  })
})
