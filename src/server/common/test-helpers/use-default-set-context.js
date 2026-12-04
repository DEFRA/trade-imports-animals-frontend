import { beforeEach } from 'vitest'

import { enterSetContext } from '../../app/shared/set-context.js'
import { SET_ID } from '../../app/sets/live-animals/set.js'

export const useDefaultSetContext = () => {
  beforeEach(() => {
    enterSetContext(SET_ID)
  })
}
