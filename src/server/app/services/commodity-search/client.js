import {
  referenceDataUrl,
  requestReferenceData
} from '../reference-data/request.js'

export const fetchCommoditySearch = (
  { path, operation },
  term,
  { page, size }
) => {
  const url = referenceDataUrl(path)
  url.searchParams.set('q', term)
  url.searchParams.set('page', String(page))
  url.searchParams.set('size', String(size))
  return requestReferenceData(operation, url, { method: 'GET' })
}
