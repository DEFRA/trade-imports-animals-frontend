import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { copy } from './copy.en.js'
import { copy as copyCy } from './copy.cy.js'

describe('#copy', () => {
  itHoldsCopyAtEveryLeaf(copy, copyCy)

  it('Should head the task list and name the sections the set has', () => {
    expect(copy.taskListHeading).toBe('Notification task list')
    expect(Object.values(copy.groups)).toEqual([
      '1. About the consignment',
      '5. Addresses'
    ])
    expect(Object.values(copyCy.groups)).toEqual([
      '1. Am y llwyth',
      '5. Cyfeiriadau'
    ])
  })

  it('Should title the commodities and import reason tasks in English and Welsh', () => {
    expect(copy.rows.commodities).toEqual({ title: 'What are you importing?' })
    expect(copy.rows.importReason).toEqual({ title: 'Main import reason' })
    expect(copyCy.rows.commodities).toEqual({
      title: 'Beth ydych chi’n ei fewnforio?'
    })
    expect(copyCy.rows.importReason).toEqual({
      title: 'Prif reswm mewnforio'
    })
  })

  it('Should title the addresses task and hint at the parties it asks for, in English and Welsh', () => {
    expect(copy.rows.addresses).toEqual({
      title: 'Consignment addresses',
      hint: 'Consignor or Exporter, Consignee, Importer and Place of Destination'
    })
    expect(copyCy.rows.addresses).toEqual({
      title: 'Cyfeiriadau’r llwyth',
      hint: 'Anfonwr neu allforiwr, derbynnydd, mewnforiwr a man cyrchfan'
    })
  })
})
