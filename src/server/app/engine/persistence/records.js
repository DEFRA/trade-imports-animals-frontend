import { currentSetId, setKeyed } from '../../shared/set-context.js'
import { countEventInBackground } from '../../../common/helpers/metrics/publish-metrics.js'

export const DRAFT = 'draft'
export const SUBMITTED = 'submitted'
export const AMEND = 'amend'
export const DELETED = 'deleted'

export const STALE_CONCURRENCY_TOKEN = 'STALE_CONCURRENCY_TOKEN'

export const isStaleConcurrencyRefusal = (error) =>
  error?.code === STALE_CONCURRENCY_TOKEN

/**
 * The concurrency token a post carries.
 *
 * @param {{ payload?: { concurrencyToken?: string } }} request - the post.
 * @returns {number|undefined} the posted token, or nothing when the post
 * carries none or a blank one.
 */
export const postedConcurrencyToken = (request) => {
  const token = request.payload?.concurrencyToken
  return token == null || token === '' ? undefined : Number(token)
}

/**
 * Refuses a post whose form was rendered from an older version of the
 * notification than the one just loaded.
 *
 * @param {{ payload?: { concurrencyToken?: string } }} request - the post.
 * @param {{ journeyId: string, concurrencyToken: number|null }} journey - the
 * notification as loaded for this request.
 * @throws {Error} with code `STALE_CONCURRENCY_TOKEN` when the posted token is
 * not the notification's current one. A post with no token passes.
 */
export const assertPostedConcurrencyTokenIsCurrent = (request, journey) => {
  const postedToken = postedConcurrencyToken(request)
  if (postedToken === undefined) {
    return
  }
  if (postedToken !== journey.concurrencyToken) {
    throw Object.assign(
      new Error(
        `Posted concurrency token ${postedToken} is not the current token of notification ${journey.journeyId}`
      ),
      { code: STALE_CONCURRENCY_TOKEN }
    )
  }
}

const unconfigured = () => {
  throw new Error('records not configured — call configureRecords() at boot')
}

const UNCONFIGURED = Object.freeze({
  create: unconfigured,
  load: unconfigured,
  list: unconfigured,
  has: unconfigured,
  replaceFulfilment: unconfigured,
  submit: unconfigured,
  amend: unconfigured,
  cancelAmend: unconfigured,
  copy: unconfigured,
  softDelete: unconfigured,
  clear: unconfigured
})

const store = setKeyed('records', { configuredBy: 'configureRecords' })

const impl = () => (store.has(currentSetId()) ? store.current() : UNCONFIGURED)

export const configureRecords = (setId, newImpl) => {
  store.configure(setId, newImpl)
}

const writeCountingConflicts = async (write) => {
  try {
    return await write()
  } catch (error) {
    if (isStaleConcurrencyRefusal(error)) {
      countEventInBackground('journey.concurrency.conflict')
    }
    throw error
  }
}

const writeCountingSuccessAndConflicts = async (metric, write) => {
  const written = await writeCountingConflicts(write)
  if (written) {
    countEventInBackground(metric)
  }
  return written
}

export const records = {
  create: async (...args) =>
    writeCountingSuccessAndConflicts('journey.started', () =>
      impl().create(...args)
    ),
  load: async (...args) => impl().load(...args),
  list: async (...args) => impl().list(...args),
  has: async (...args) => impl().has(...args),
  replaceFulfilment: async (...args) =>
    writeCountingConflicts(() => impl().replaceFulfilment(...args)),
  submit: async (...args) =>
    writeCountingSuccessAndConflicts('journey.submitted', () =>
      impl().submit(...args)
    ),
  amend: async (...args) =>
    writeCountingSuccessAndConflicts('journey.amended', () =>
      impl().amend(...args)
    ),
  cancelAmend: async (...args) => impl().cancelAmend(...args),
  copy: async (...args) =>
    writeCountingSuccessAndConflicts('journey.copied', () =>
      impl().copy(...args)
    ),
  softDelete: async (...args) =>
    writeCountingSuccessAndConflicts('journey.deleted', () =>
      impl().softDelete(...args)
    ),
  clear: async (...args) => impl().clear(...args)
}
