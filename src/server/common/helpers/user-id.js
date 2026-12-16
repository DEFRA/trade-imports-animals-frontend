import { AsyncLocalStorage } from 'node:async_hooks'

import { buildActor } from './actor-helpers.js'

const storage = new AsyncLocalStorage()

export const userIdOf = (request) => buildActor(request?.auth?.credentials)?.id

export const currentUserId = () => storage.getStore()

export const withUserId = (userId, fn) => storage.run(userId, fn)
