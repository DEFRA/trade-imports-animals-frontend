import { actionsPrefixed } from '../../action-prefix.js'

export const REMOVE_ACTION_PREFIX = 'remove:'

const removeAction = actionsPrefixed(REMOVE_ACTION_PREFIX)

export const removeActionFor = removeAction.actionFor

export const isRemoveAction = removeAction.isAction

export const removedUploadIdOf = removeAction.keyOf
