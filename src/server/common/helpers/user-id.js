import { AsyncLocalStorage } from 'node:async_hooks'

import { buildActor } from './actor-helpers.js'

const storage = new AsyncLocalStorage()

export const sessionUserId = (credentials) => buildActor(credentials)?.id

export const userIdOf = (request) => sessionUserId(request?.auth?.credentials)

export const currentUserId = () => storage.getStore()

export const withUserId = (userId, fn) => storage.run(userId, fn)
