import { nunjucksConfig } from '../../../config/nunjucks/nunjucks.js'
import { documentOf } from './document-of.js'

const environment = nunjucksConfig.options.compileOptions.environment

/**
 * Renders a view to HTML, for a signed-in user unless the context holds its own userSession.
 *
 * @param {{ view: string, context: object }} rendering the template path, without its extension, and its context
 * @returns {string}
 */
export const renderedHtmlOf = ({ view, context }) =>
  environment.render(`${view}.njk`, {
    userSession: { isAuthenticated: true, displayName: 'Sam Example' },
    getAssetPath: (asset) => `/assets/${asset}`,
    ...context
  })

/**
 * Renders a view as renderedHtmlOf does, into a DOM document to query.
 *
 * @param {{ view: string, context: object }} rendering the template path, without its extension, and its context
 * @returns {Document}
 */
export const renderedPageOf = (rendering) =>
  documentOf(renderedHtmlOf(rendering))
