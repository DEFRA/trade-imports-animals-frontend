/**
 * An anchored matcher for a URL under a set's mount, with or without a trail.
 *
 * @param {string} base - the set's mount path.
 * @returns {(pathPattern: string) => RegExp} builds the matcher from the path under the mount, as regex source.
 */
export const urlUnderBaseOf = (base) => (pathPattern) =>
  new RegExp(`^https?://[^/]+${base}${pathPattern}(?:[?&]from=[^#]*)?$`)

/**
 * Reads the journey id from the URL of a page under a set's mount.
 *
 * @param {string} base - the set's mount path.
 * @returns {(page: import('@playwright/test').Page) => string} reads the journey id.
 */
export const journeyIdFromPageUnder = (base) => (page) => {
  const match = new URL(page.url()).pathname
    .slice(base.length)
    .match(/^\/notifications\/([^/]+)/)
  if (!match) throw new Error(`No journey id in URL: ${page.url()}`)
  return match[1]
}
