import * as state from '../../engine/index.js'

export const itahcUploaded = (answers, evaluation) =>
  state
    .collectionView(answers, ['documents'], evaluation)
    .some(({ entry }) => entry.accompanyingDocumentType === 'ITAHC')
