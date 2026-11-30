import {
  itemsOnPage,
  pageCountOf as pageCountFor,
  servedPageOf as servedPageFor
} from '../../../../../../../../shared/paging.js'

export { paginationLinks } from '../../../../../../../../shared/paging.js'

export const ADDRESSES_A_PAGE = 8

export const pageCountOf = (addressesFoundCount) =>
  pageCountFor(addressesFoundCount, ADDRESSES_A_PAGE)

export const servedPageOf = (requestedPage, addressesFoundCount) =>
  servedPageFor(requestedPage, addressesFoundCount, ADDRESSES_A_PAGE)

export const addressesOnPage = (addresses, page) =>
  itemsOnPage(addresses, page, ADDRESSES_A_PAGE)
