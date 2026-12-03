import { nunjucksConfig } from '../../../../config/nunjucks/nunjucks.js'
import {
  documentOf,
  trimmedTextOf
} from '../../../common/test-helpers/document-of.js'
import { copy as sharedCopy } from '../copy.en.js'

const environment = nunjucksConfig.options.compileOptions.environment

export const renderConfirmation = (context) =>
  documentOf(
    environment.render('shared/confirmation-page/template.njk', {
      pageTitle: context.copy.title,
      sharedCopy,
      userSession: { isAuthenticated: true, displayName: 'Sam Example' },
      getAssetPath: (asset) => `/assets/${asset}`,
      referenceNumber: 'ABC-123',
      dashboardHref: '/',
      createAction: '/notifications',
      crumb: 'test-crumb',
      ...context
    })
  )

export const headingsOf = (document) =>
  [...document.querySelectorAll('main h2')].map(trimmedTextOf)

export const elementsUnderHeading = (document, headingText) => {
  const heading = [...document.querySelectorAll('main h2')].find(
    (element) => trimmedTextOf(element) === headingText
  )
  const elements = []
  let next = heading.nextElementSibling
  while (next && next.tagName !== 'H2') {
    elements.push([
      next.tagName,
      next.tagName === 'UL'
        ? [...next.querySelectorAll('li')].map(trimmedTextOf)
        : trimmedTextOf(next)
    ])
    next = next.nextElementSibling
  }
  return elements
}

export const outstandingItemsOf = (document) =>
  [...document.querySelectorAll('main h2 + p + ul li')].map(trimmedTextOf)
