const WRAPPER = '.govuk-file-upload-wrapper'
const BUTTON = '.govuk-file-upload-button'
const INPUT = 'input[type="file"]'

export const uploadControl = (input) =>
  input.closest(WRAPPER)?.querySelector(BUTTON) ?? input

export const uploadInput = (control) =>
  control.closest(WRAPPER)?.querySelector(INPUT) ?? control

export const uploadAnchor = (input) => input.closest(WRAPPER) ?? input
