import { statusCodes } from '../constants/status-codes.js'
import { journeyEventFields } from './logging/log-fields.js'

const VIEW_MODEL_HEADER = 'x-prototype-view-model'

const plainValueOf = (value, ancestors) => {
  if (typeof value === 'function') {
    return undefined
  }
  if (value === null || typeof value !== 'object') {
    return value
  }
  if (ancestors.includes(value)) {
    return undefined
  }
  const path = [...ancestors, value]
  if (Array.isArray(value)) {
    return value.map((item) => plainValueOf(item, path) ?? null)
  }
  return Object.fromEntries(
    Object.entries(value)
      .map(([key, member]) => [key, plainValueOf(member, path)])
      .filter(([, member]) => member !== undefined)
  )
}

const answerWithViewContext = (request, h) => {
  const { response } = request
  if (
    request.headers[VIEW_MODEL_HEADER] !== '1' ||
    response.variety !== 'view'
  ) {
    return h.continue
  }
  request.logger.info(
    journeyEventFields({ journeyId: request.params?.journeyId }),
    'Answering the page view context as JSON'
  )
  return h
    .response(plainValueOf(response.source.context ?? {}, []))
    .type('application/json')
    .code(statusCodes.ok)
}

/**
 * Answers a rendered page's view context as JSON to a request carrying
 * `x-prototype-view-model: 1`.
 * @satisfies {import('@hapi/hapi').Plugin}
 */
const viewModelRead = {
  plugin: {
    name: 'view-model-read',
    register: (server) => {
      server.ext('onPreResponse', answerWithViewContext)
    }
  }
}

export { viewModelRead, VIEW_MODEL_HEADER }
