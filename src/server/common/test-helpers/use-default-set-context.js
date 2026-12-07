import { beforeEach } from 'vitest'

import { enterSetContext } from '../../app/shared/set-context.js'
import { SET_ID } from '../../../../test/fixtures/index.js'

export const useDefaultSetContext = () => {
  beforeEach(() => {
    enterSetContext(SET_ID)
  })
}
