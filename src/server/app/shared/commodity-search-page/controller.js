import Boom from '@hapi/boom'

import * as state from '../../engine/index.js'
import { HTTP_STATUS_BAD_REQUEST } from '../../lib/http-status.js'
import * as kit from '../kit.js'
import { pagePath, pageRoutePath } from '../paths.js'
import { commitSelection } from './actions/commit-selection.js'
import { isSearchable, normaliseQuery } from './search-query.js'
import {
  droppedKeysFromPayload,
  mergedKeysFromPayload,
  storedKeys
} from './selection/selected-keys.js'
import { isRemoveAction, removeKeyOf } from './selection/remove-action.js'
import {
  knownRowsByKey,
  replaceStoredSearchRows,
  resultRows
} from './selection/rows.js'
import { commodityGroups } from './view-model/commodity-groups.js'
import { selectedSummary } from './view-model/selected-summary.js'

export const SEARCH_FIELD = 'commoditySearch'

const view = 'shared/commodity-search-page/search'
const resultsView = 'shared/commodity-search-page/search-results'

const SEARCH_ACTION = 'search'
const CLEAR_ACTION = 'clear'

const rowsFor = (keys, rowsByKey) => keys.map((key) => rowsByKey.get(key))

const speciesCountOf = (groups) =>
  groups.reduce((count, group) => count + group.items.length, 0)

const logDroppedKeys = (request, { droppedKeys }) => {
  if (droppedKeys.length > 0) {
    request.logger.warn(
      { journeyId: request.params.journeyId, droppedKeys },
      'Commodity choices not in the stored search rows were dropped'
    )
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

const resultsContext = (
  copy,
  current,
  { selected, results = null, query = '' }
) => {
  const groups = commodityGroups(results, selected, query)
  const onScreen = new Set(
    groups.flatMap((group) => group.items.map((item) => item.value))
  )
  return {
    copy,
    commodityGroups: groups,
    noResults: isSearchable(query) && groups.length === 0,
    carriedKeys: selected.filter((key) => !onScreen.has(key)),
    selectedSummary: selectedSummary(
      rowsFor(selected, knownRowsByKey(current)),
      copy
    )
  }
}

const announcementFor = (
  copy,
  query,
  { noResults, commodityGroups: groups }
) => {
  if (!isSearchable(query)) {
    return ''
  }
  return noResults
    ? copy.noResults
    : copy.resultsAvailable(speciesCountOf(groups))
}

const renderSearchPage = (
  { page, copy, resultsSlug, honouredReturnOf },
  request,
  h,
  current,
  { errorText = null, ...shown }
) => {
  const errors = errorText ? { [SEARCH_FIELD]: errorText } : {}
  return h.view(view, {
    ...kit.base(copy.title, {
      backLink: honouredReturnOf(request) ?? kit.trailBackLink(request),
      journey: current.journey,
      page
    }),
    copy,
    query: shown.query ?? '',
    results: resultsContext(copy, current, shown),
    resultsUrl: pagePath(request.params.journeyId, resultsSlug),
    errors,
    errorSummary: kit.errorSummary(errors)
  })
}

const renderResultsFragment = ({ copy }, _request, h, current, shown) => {
  const results = resultsContext(copy, current, shown)
  return h.view(resultsView, {
    results,
    announcement: announcementFor(copy, shown.query, results)
  })
}

const searchAndStoreRows = async (
  search,
  request,
  h,
  rowsByKey,
  { selected, query }
) => {
  const results = isSearchable(query)
    ? await search(query, { size: 100 })
    : null
  await replaceStoredSearchRows(request, h, [
    ...rowsByKey.values(),
    ...resultRows(results)
  ])
  const current = await state.get(request, h)
  return { current, shown: { selected, results, query } }
}

const searchStoreAndRender = async (
  search,
  request,
  h,
  posted,
  renderShown
) => {
  const { current, shown } = await searchAndStoreRows(
    search,
    request,
    h,
    posted.rowsByKey,
    { selected: selectionAfterRemoval(posted), query: posted.query }
  )
  return renderShown(request, h, current, shown)
}

const renderSelectionRequired = async (
  search,
  copy,
  render,
  request,
  h,
  posted
) => {
  const { current, shown } = await searchAndStoreRows(
    search,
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

export const commoditySearchPageController = ({
  page,
  copy,
  search,
  seedLine,
  honouredReturnOf = () => undefined
}) => {
  const resultsSlug = `${page.slug}/results`
  const rendering = { page, copy, resultsSlug, honouredReturnOf }

  const render = (request, h, current, shown) =>
    renderSearchPage(rendering, request, h, current, shown)

  const renderResults = (request, h, current, shown) =>
    renderResultsFragment(rendering, request, h, current, shown)

  const searchStoreRowsAndRender = (request, h, posted, renderShown) =>
    searchStoreAndRender(search, request, h, posted, renderShown)

  const get = async (request, h) => {
    const current = await state.get(request, h)
    return render(request, h, current, {
      selected: storedKeys(current.answers)
    })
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
      return renderSelectionRequired(search, copy, render, request, h, posted)
    }

    return commitSelection(
      request,
      h,
      rowsFor(posted.selected, posted.rowsByKey),
      { page, seedLine, honouredReturnOf }
    )
  }

  const postResults = async (request, h) => {
    const posted = await readPost(request, h)
    logDroppedKeys(request, posted)
    return (
      refuseUnknownRemoval(request, posted) ??
      searchStoreRowsAndRender(request, h, posted, renderResults)
    )
  }

  return {
    meta: { ...page, collects: ['commodityLines'] },
    resultsSlug,
    routes: [
      ...kit.pageRoutes(page, { get, post }),
      {
        method: 'POST',
        path: pageRoutePath(resultsSlug),
        options: kit.pageRouteOptions(page),
        handler: postResults
      }
    ]
  }
}
