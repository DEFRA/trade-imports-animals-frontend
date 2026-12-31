import { readFileSync } from 'node:fs'

/**
 * The image the tests start a container from, read from the `FROM` line of
 * `<name>.Dockerfile` in this folder.
 *
 * @param {string} name - The Dockerfile's name without `.Dockerfile`, such as `redis`
 * @returns {string} the image reference, such as `redis:7.2.3-alpine3.18`
 * @throws {Error} when the Dockerfile has no `FROM` line
 */
export const containerImage = (name) => {
  const dockerfile = readFileSync(
    new URL(`./${name}.Dockerfile`, import.meta.url),
    'utf8'
  )
  const fromLine = /^FROM\s+(\S+)/m.exec(dockerfile)
  if (!fromLine) {
    throw new Error(`${name}.Dockerfile has no FROM line`)
  }
  return fromLine[1]
}
