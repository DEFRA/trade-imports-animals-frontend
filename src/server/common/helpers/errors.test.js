import Boom from '@hapi/boom'
import { vi } from 'vitest'

import { catchAll } from './errors.js'
import { createServer } from '../../server.js'
import { statusCodes } from '../constants/status-codes.js'
import { mockOidcConfig } from '../test-helpers/mock-oidc-config.js'
import { loggedBackendRefusal } from '../../app/engine/test-support.js'
import {
  ECS_PLATFORM_FIELDS,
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
  const errorPage = 'shared/error'
  const REQUEST_FAILED_MESSAGE = 'Request failed'
  const boomRequest = (response, params = {}) => ({
    response,
    params,
    logger: recordingLogger()
  })
  const mockRequest = (statusCode, params) =>
    boomRequest(Boom.boomify(new Error('Page failed'), { statusCode }), params)
  const requestFailedLine = (statusCode, fields = {}) => ({
    ...ECS_PLATFORM_FIELDS,
    'log.level': 'error',
    message: REQUEST_FAILED_MESSAGE,
    http: { response: { status_code: statusCode } },
    ...fields
  })
  const mockToolkitView = vi.fn()
  const mockToolkitCode = vi.fn()
  const mockToolkit = {
    view: mockToolkitView.mockReturnThis(),
    code: mockToolkitCode.mockReturnThis(),
    continue: Symbol('continue')
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const expectedContext = (pageTitle, heading) =>
    expect.objectContaining({
      pageTitle,
      heading,
      message: pageTitle,
      recoverableError: false
    })

  test('Should provide expected "Not Found" page', () => {
    const request = mockRequest(statusCodes.notFound)
    catchAll(request, mockToolkit)

    expect(request.logger.entries).toEqual([])
    expect(mockToolkitView).toHaveBeenCalledWith(
      errorPage,
      expectedContext('Page not found', statusCodes.notFound)
    )
    expect(mockToolkitCode).toHaveBeenCalledWith(statusCodes.notFound)
  })

  test('Should provide expected "Forbidden" page', () => {
    const request = mockRequest(statusCodes.forbidden)
    catchAll(request, mockToolkit)

    expect(request.logger.entries).toEqual([])
    expect(mockToolkitView).toHaveBeenCalledWith(
      errorPage,
      expectedContext('Forbidden', statusCodes.forbidden)
    )
    expect(mockToolkitCode).toHaveBeenCalledWith(statusCodes.forbidden)
  })

  test('Should provide expected "Unauthorized" page', () => {
    const request = mockRequest(statusCodes.unauthorized)
    catchAll(request, mockToolkit)

    expect(request.logger.entries).toEqual([])
    expect(mockToolkitView).toHaveBeenCalledWith(
      errorPage,
      expectedContext(
        'You need to sign in to view this page',
        statusCodes.unauthorized
      )
    )
    expect(mockToolkitCode).toHaveBeenCalledWith(statusCodes.unauthorized)
  })

  test('Should provide expected "Bad Request" page', () => {
    const request = mockRequest(statusCodes.badRequest)
    catchAll(request, mockToolkit)

    expect(request.logger.entries).toEqual([])
    expect(mockToolkitView).toHaveBeenCalledWith(
      errorPage,
      expectedContext(
        'There is a problem with your request',
        statusCodes.badRequest
      )
    )
    expect(mockToolkitCode).toHaveBeenCalledWith(statusCodes.badRequest)
  })

  test('Should provide expected default page', () => {
    const request = mockRequest(statusCodes.imATeapot)
    catchAll(request, mockToolkit)

    expect(request.logger.entries).toEqual([])
    expect(mockToolkitView).toHaveBeenCalledWith(
      errorPage,
      expectedContext('Something went wrong', statusCodes.imATeapot)
    )
    expect(mockToolkitCode).toHaveBeenCalledWith(statusCodes.imATeapot)
  })

  test('Should provide expected "Something went wrong" page and log the error with its status for internalServerError', () => {
    const request = mockRequest(statusCodes.internalServerError)
    catchAll(request, mockToolkit)

    expect(request.logger.entries).toEqual([
      requestFailedLine(statusCodes.internalServerError, {
        error: {
          type: 'Error',
          message: 'Page failed',
          stack_trace: expect.stringMatching(/^Error: Page failed\n/)
        }
      })
    ])
    expect(mockToolkitView).toHaveBeenCalledWith(
      errorPage,
      expectedContext('Something went wrong', statusCodes.internalServerError)
    )
    expect(mockToolkitCode).toHaveBeenCalledWith(
      statusCodes.internalServerError
    )
  })

  test('Should log the cause and dataset a server error carries in place of the error itself', () => {
    const cause = new Error('connect ECONNREFUSED')
    const request = mockRequest(statusCodes.serviceUnavailable)
    request.response.data = { dataset: 'countries', cause }

    catchAll(request, mockToolkit)

    expect(request.logger.entries).toEqual([
      requestFailedLine(statusCodes.serviceUnavailable, {
        message: `${REQUEST_FAILED_MESSAGE} for dataset countries`,
        error: {
          type: 'Error',
          message: 'connect ECONNREFUSED',
          stack_trace: expect.stringMatching(/^Error: connect ECONNREFUSED\n/)
        }
      })
    ])
  })

  test('Should log a refusal already logged where it was raised with the page status, the journey id and no error', () => {
    const request = boomRequest(
      Boom.boomify(loggedBackendRefusal('submit-notification')),
      { journeyId: 'journey-1' }
    )

    catchAll(request, mockToolkit)

    expect(request.logger.entries).toEqual([
      requestFailedLine(statusCodes.internalServerError, {
        event: { reference: 'journey-1' }
      })
    ])
  })

  test('Should leave non-Boom responses untouched', () => {
    const result = catchAll(
      { response: { statusCode: 302 }, logger: recordingLogger() },
      mockToolkit
    )

    expect(result).toBe(mockToolkit.continue)
    expect(mockToolkitView).not.toHaveBeenCalled()
    expect(mockToolkitCode).not.toHaveBeenCalled()
  })
})
