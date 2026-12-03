import { escapeHtml } from '../../../../../../shared/escape-html.js'

const REFUSED_TAG_CLASSES = 'govuk-tag--red'

const SCAN_TAG_KEYS = new Set([
  'COMPLETE',
  'REJECTED',
  'REJECTED_FILE_VIRUS',
  'REJECTED_FILE_UPLOAD_FAILED',
  'REJECTED_FILE_DOWNLOAD_FAILED',
  'PENDING'
])

/**
 * Which tag a settled document shows: the one written for the reason it was refused for, or the
 * plain refusal when the upload service gave a reason this page has no wording for.
 *
 * @param {object} document - a document carrying its scan status and, when refused, the reason
 * @returns {string} the key into the scan status tags
 */
export const tagKeyFor = ({ scanStatus, rejectionReason }) => {
  const perReason = `${scanStatus}_${rejectionReason}`
  return SCAN_TAG_KEYS.has(perReason) ? perReason : scanStatus
}

/**
 * The scan status tags of a set's documents page, worded by its copy.
 *
 * @param {object} copy - the set's documents copy.
 */
export const scanStatusFragments = (copy) => {
  const scanStatusTags = {
    COMPLETE: {
      text: copy.scanTags.complete,
      classes: 'govuk-tag--green',
      announcement: copy.announce.safe
    },
    REJECTED: {
      text: copy.scanTags.rejected,
      classes: REFUSED_TAG_CLASSES,
      announcement: copy.announce.rejected
    },
    REJECTED_FILE_VIRUS: {
      text: copy.scanTags.virusFound,
      classes: REFUSED_TAG_CLASSES,
      announcement: copy.announce.virusFound
    },
    REJECTED_FILE_UPLOAD_FAILED: {
      text: copy.scanTags.uploadFailed,
      classes: REFUSED_TAG_CLASSES,
      announcement: copy.announce.uploadFailed
    },
    REJECTED_FILE_DOWNLOAD_FAILED: {
      text: copy.scanTags.downloadFailed,
      classes: REFUSED_TAG_CLASSES,
      announcement: copy.announce.downloadFailed
    },
    PENDING: { text: copy.scanTags.scanning, classes: 'govuk-tag--blue' }
  }

  const unknownTag = {
    text: copy.scanTags.unknown,
    classes: 'govuk-tag--grey'
  }

  const scanCopyJson = JSON.stringify({
    ...scanStatusTags,
    UNKNOWN: unknownTag
  })

  const statusTagHtml = (tagKey, reference) => {
    const tag = scanStatusTags[tagKey] ?? unknownTag
    return (
      `<span class="govuk-visually-hidden">${escapeHtml(copy.scanStatusHidden(reference))}</span>` +
      `<strong class="govuk-tag ${tag.classes}">${tag.text}</strong>`
    )
  }

  return { scanCopyJson, statusTagHtml }
}
