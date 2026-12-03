import { documentTypes } from '../../../../services/document-types/index.js'

export const documentTypeItems = (copy) => [
  { value: '', text: copy.documentType.selectText },
  ...documentTypes().map((code) => ({
    value: code,
    text: copy.types[code]
  }))
]
