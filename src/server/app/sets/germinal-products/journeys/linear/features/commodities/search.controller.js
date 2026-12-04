import { journeyEventFields } from '../../../../../../../common/helpers/logging/log-fields.js'
import { messageNaming } from '../../../../../../../common/helpers/logging/message-naming.js'
import Boom from '@hapi/boom'

import { TEMPLATES } from '../../config.js'
import * as state from '../../../../../../engine/index.js'
import { HTTP_STATUS_BAD_REQUEST } from '../../../../../../lib/http-status.js'
import * as kit from '../../../../../../shared/kit.js'
import { copyFor } from '../../../../../../shared/copy.js'
import { pagePath, pageRoutePath } from '../../../../../../shared/paths.js'
import { commodityQuestionReturn } from './commodity-question-detour.js'
import { commoditiesPage as page } from './page.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'
import { search } from '../../../../services/commodities/search.js'
import { commitSelection } from './search/actions/commit-selection.js'
import { isSearchable, normaliseQuery } from './search/search-query.js'
import {
  droppedKeysFromPayload,
  mergedKeysFromPayload,
  storedKeys
} from './search/selection/selected-keys.js'
import {
  isRemoveAction,
  removeKeyOf
} from './search/selection/remove-action.js'
import {
  knownRowsByKey,
  replaceStoredSearchRows,
  resultRows
} from './search/selection/rows.js'
import { commodityGroups } from './search/view-model/commodity-groups.js'
import { selectedSummary } from './search/view-model/selected-summary.js'

export const meta = { ...page, collects: ['commodityLines'] }
const view = `${TEMPLATES}/features/commodities/search/search`
const resultsView = `${TEMPLATES}/features/commodities/search/search-results`

const copy = copyFor({ en, cy }).search

export const SEARCH_FIELD = 'commoditySearch'
export const RESULTS_SLUG = `${page.slug}/results`

const SEARCH_ACTION = 'search'
const CLEAR_ACTION = 'clear'

const searchFor = (query) =>
  isSearchable(query) ? search(query, { size: 100 }) : null

const rowsFor = (keys, rowsByKey) => keys.map((key) => rowsByKey.get(key))

const resultsContext = (current, { selected, results = null, query = '' }) => {
  const groups = commodityGroups(results, selected, query)
  const onScreen = new Set(
    groups.flatMap((group) => group.items.map((item) => item.value))
  )
  return {
    copy,
    commodityGroups: groups,
    noResults: isSearchable(query) && groups.length === 0,
    carriedKeys: selected.filter((key) => !onScreen.has(key)),
    selectedSummary: selectedSummary(rowsFor(selected, knownRowsByKey(current)))
  }
}

const render = (request, h, current, { errorText = null, ...shown }) => {
  const errors = errorText ? { [SEARCH_FIELD]: errorText } : {}
  return h.view(view, {
    ...kit.base(copy.title, {
      backLink:
        commodityQuestionReturn(request).honouredReturn ??
        kit.trailBackLink(request),
      journey: current.journey,
      page
    }),
    copy,
    query: shown.query ?? '',
    results: resultsContext(current, shown),
    resultsUrl: pagePath(request.params.journeyId, RESULTS_SLUG),
    errors,
    errorSummary: kit.errorSummary(errors)
  })
}

const speciesCountOf = (groups) =>
  groups.reduce((count, group) => count + group.items.length, 0)

const announcementFor = (query, { noResults, commodityGroups: groups }) => {
  if (!isSearchable(query)) {
    return ''
  }
  return noResults
    ? copy.noResults
    : copy.resultsAvailable(speciesCountOf(groups))
}

const renderResults = (_request, h, current, shown) => {
  const results = resultsContext(current, shown)
  return h.view(resultsView, {
    results,
    announcement: announcementFor(shown.query, results)
  })
}

const get = async (request, h) => {
  const current = await state.get(request, h)
  return render(request, h, current, {
    selected: storedKeys(current.answers)
  })
}

const searchAndStoreRows = async (
  request,
  h,
  rowsByKey,
  { selected, query }
) => {
  const results = await searchFor(query)
  await replaceStoredSearchRows(request, h, [
    ...rowsByKey.values(),
    ...resultRows(results)
  ])
  const current = await state.get(request, h)
  return { current, shown: { selected, results, query } }
}

const logDroppedKeys = (request, { droppedKeys }) => {
  if (droppedKeys.length > 0) {
    request.logger.warn(
      journeyEventFields({ journeyId: request.params.journeyId }),
      messageNaming(
        'Commodity choices not in the stored search rows were dropped',
        { droppedKeys }
      )
    )
  }
}

const readPost = async (request, h) => {
  const payload = request.payload ?? {}
  const action = String(payload.action ?? '')
  const query = normaliseQuery(payload[SEARCH_FIELD])
  const rowsByKey = knownRowsByKey(await state.get(request, h))
  if (action === CLEAR_ACTION) {
    return { action, query, rowsByKey, selected: [], droppedKeys: [] }
  }
  return {
    action,
    query,
    rowsByKey,
    selected: mergedKeysFromPayload(payload, rowsByKey),
    droppedKeys: droppedKeysFromPayload(payload, rowsByKey)
  }
}

const refreshesWithoutSaving = (action) =>
  action === SEARCH_ACTION || action === CLEAR_ACTION || isRemoveAction(action)

const selectionAfterRemoval = ({ action, selected }) =>
  isRemoveAction(action)
    ? selected.filter((key) => key !== removeKeyOf(action))
    : selected

const refuseUnknownRemoval = (request, { action, rowsByKey }) => {
  if (!isRemoveAction(action) || rowsByKey.has(removeKeyOf(action))) {
    return null
  }
  kit.logRefusal(request, {
    reason: 'no-species-for-key',
    key: removeKeyOf(action)
  })
  return Boom.badRequest()
}

const searchStoreRowsAndRender = async (request, h, posted, renderShown) => {
  const { current, shown } = await searchAndStoreRows(
    request,
    h,
    posted.rowsByKey,
    { selected: selectionAfterRemoval(posted), query: posted.query }
  )
  return renderShown(request, h, current, shown)
}

const post = async (request, h) => {
  const posted = await readPost(request, h)
  logDroppedKeys(request, posted)

  if (refreshesWithoutSaving(posted.action)) {
    return (
      refuseUnknownRemoval(request, posted) ??
      searchStoreRowsAndRender(request, h, posted, render)
    )
  }

  if (posted.selected.length === 0) {
    const { current, shown } = await searchAndStoreRows(
      request,
      h,
      posted.rowsByKey,
      { selected: [], query: posted.query }
    )
    const response = render(request, h, current, {
      ...shown,
      errorText: copy.errors.selectCommodity
    })
    return response.code(HTTP_STATUS_BAD_REQUEST)
  }

  return commitSelection(request, h, rowsFor(posted.selected, posted.rowsByKey))
}

const postResults = async (request, h) => {
  const posted = await readPost(request, h)
  logDroppedKeys(request, posted)
  return (
    refuseUnknownRemoval(request, posted) ??
    searchStoreRowsAndRender(request, h, posted, renderResults)
  )
}

export const routes = [
  ...kit.pageRoutes(page, { get, post }),
  {
    method: 'POST',
    path: pageRoutePath(RESULTS_SLUG),
    options: kit.pageRouteOptions(page),
    handler: postResults
  }
]
