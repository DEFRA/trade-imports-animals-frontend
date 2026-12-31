import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const SETS_DIR = fileURLToPath(new URL('./sets', import.meta.url))

const featuresDirOf = (setId) =>
  path.join(SETS_DIR, setId, 'journeys', 'linear', 'features')

export const setIds = readdirSync(SETS_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)

export const setFeatureIds = setIds.flatMap((setId) =>
  readdirSync(featuresDirOf(setId), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `${setId}/${entry.name}`)
)

/** The folder of a feature named `<set id>/<feature>`. */
export const featureFolderOf = (setFeatureId) => {
  const [setId, feature] = setFeatureId.split('/')
  return path.join(featuresDirOf(setId), feature)
}
