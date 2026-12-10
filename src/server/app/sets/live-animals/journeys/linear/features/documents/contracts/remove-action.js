import { copyFor } from '../../../../../../../shared/copy.js'
import { escapeHtml } from '../../../../../../../../../shared/escape-html.js'
import { visuallyHiddenText } from '../../../../../../../../common/visually-hidden-text.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'
import { actionsPrefixed } from '../../action-prefix.js'
import { deleteDocumentHref } from './delete-document-path.js'
import { REMOVE_LINK_ATTRIBUTE } from './remove-link-attribute.js'

const copy = copyFor({ en, cy })

const removeAction = actionsPrefixed('remove:')

export const removeActionFor = removeAction.actionFor

export const isRemoveAction = removeAction.isAction

export const removedUploadIdOf = removeAction.keyOf

export const removeLink = ({ request, journeyId, uploadId, reference }) => {
  const href = escapeHtml(deleteDocumentHref(request, journeyId, uploadId))
  const hiddenReference = visuallyHiddenText(` ${reference}`)
  const classes =
    'govuk-link govuk-!-display-inline-block govuk-!-padding-top-1 govuk-!-padding-bottom-1 govuk-!-margin-left-3'
  return `<a class="${classes}" ${REMOVE_LINK_ATTRIBUTE} href="${href}">${escapeHtml(copy.remove)}${hiddenReference}</a>`
}
