import { AsyncLocalStorage } from 'node:async_hooks'

const storage = new AsyncLocalStorage()

export const currentOrganisationId = () => storage.getStore()?.organisationId

export const currentUserId = () => storage.getStore()?.userId

export const withRequestIds = ({ organisationId, userId }, fn) =>
  storage.run({ organisationId, userId }, fn)
