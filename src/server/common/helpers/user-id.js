import { buildActor } from './actor-helpers.js'

export const sessionUserId = (credentials) => buildActor(credentials)?.id

export const userIdOf = (request) => sessionUserId(request?.auth?.credentials)
