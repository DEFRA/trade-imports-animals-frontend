import { describe, expect, it } from 'vitest'

import { copy } from './copy.en.js'
import { copy as cy } from './copy.cy.js'

describe('delete-notification copy module', () => {
  it('Should keep every copy value non-empty', () => {
    for (const [key, value] of Object.entries(copy)) {
      expect(typeof value, `${key} must be a string`).toBe('string')
      expect(value.trim().length, `${key} must not be empty`).toBeGreaterThan(0)
    }
  })

  it('Should carry the spec strings verbatim', () => {
    expect(copy).toEqual({
      title: 'Delete this notification?',
      referenceNumberLabel: 'Reference number',
      commodityLabel: 'Commodity',
      numberLabel: 'Number',
      originLabel: 'Origin',
      question: 'Confirm that you want to delete this notification.',
      warning: 'This action cannot be undone.',
      confirmButton: 'Yes, delete',
      noLink: 'No, cancel'
    })
  })

  it('Should carry the machine-draft Welsh for the same leaves', () => {
    expect(cy).toEqual({
      title: "Dileu'r hysbysiad hwn?",
      referenceNumberLabel: 'Rhif cyfeirnod',
      commodityLabel: 'Nwydd',
      numberLabel: 'Nifer',
      originLabel: 'Tarddiad',
      question: "Cadarnhewch eich bod am ddileu'r hysbysiad hwn.",
      warning: 'Ni ellir dadwneud y weithred hon.',
      confirmButton: 'Iawn, dileu',
      noLink: 'Na, canslo'
    })
  })
})
