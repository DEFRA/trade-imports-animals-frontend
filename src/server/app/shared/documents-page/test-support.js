export const documentsCopy = {
  file: { or: 'or' },
  errors: {
    fileRequired: 'Upload a document',
    fileEmpty: 'The selected file is empty',
    fileVirus: 'The selected file contains a virus',
    fileDownloadFailed: 'The selected file could not be downloaded',
    uploadFailed: 'The selected file could not be uploaded. Try again.',
    fileType: (allowedTypesHint) =>
      `The selected file must be a ${allowedTypesHint}`,
    oversize: (maxSizeLabel) =>
      `The selected file must be smaller than ${maxSizeLabel}`,
    someNoLongerValid: 'Some documents are no longer valid'
  }
}
