import { linkActionButton } from '../../../../common/components/link-action-button.js'
import { actionsPrefixed } from '../../action-prefix.js'

const removeAction = actionsPrefixed('remove:')

export const removeButton = (copy, index) =>
  linkActionButton({
    action: removeAction.actionFor(index),
    text: copy.remove,
    hiddenText: copy.removeHidden(index + 1),
    classes: 'govuk-!-margin-left-3'
  })

export const isRemoveAction = removeAction.isAction

export const removeIndexOf = (action) => Number(removeAction.keyOf(action))
