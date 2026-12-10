import * as state from '../../../../../../../engine/index.js'

export const UPLOAD_ID_PATTERN = /^[a-zA-Z0-9-]+$/

export const heldUpload = (answers, evaluation, uploadId) =>
  state
    .collectionView(answers, ['documents'], evaluation)
    .find(({ entry }) => entry.uploadId === uploadId)

export const ownsUpload = (answers, evaluation, uploadId) =>
  Boolean(heldUpload(answers, evaluation, uploadId))
