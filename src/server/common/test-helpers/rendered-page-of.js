import { nunjucksConfig } from '../../../config/nunjucks/nunjucks.js'
import { documentOf } from './document-of.js'

const environment = nunjucksConfig.options.compileOptions.environment

/**
 * Renders a view for a signed-in user into a DOM document to query.
 *
 * @param {{ view: string, context: object }} rendering the template path, without its extension, and its context
 * @returns {Document}
 */
export const renderedPageOf = ({ view, context }) =>
  documentOf(
    environment.render(`${view}.njk`, {
      ...context,
      userSession: { isAuthenticated: true, displayName: 'Sam Example' },
      getAssetPath: (asset) => `/assets/${asset}`
    })
  )
