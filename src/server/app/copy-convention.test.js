import { readdirSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

import { leaves, isCopyLeaf } from './shared/copy-leaves.js'
import { copy as sharedCopy, validatorDefaults } from './shared/copy.en.js'
import { featureFolderOf, setFeatureIds } from './set-features-test-support.js'

const filesOf = (setFeature, ...segments) =>
  readdirSync(path.join(featureFolderOf(setFeature), ...segments))

const featuresWithTemplates = setFeatureIds.filter((setFeature) =>
  readdirSync(featureFolderOf(setFeature), { recursive: true }).some((file) =>
    String(file).endsWith('.njk')
  )
)

describe('copy convention — every feature owns its copy', () => {
  it('Should find the feature folders', () => {
    expect(featuresWithTemplates.length).toBeGreaterThan(0)
  })

  it.each(featuresWithTemplates)(
    'Should give %s a copy/ folder with copy.en.js, copy.cy.js and copy.test.js',
    (feature) => {
      const files = filesOf(feature, 'copy')
      expect(files, `${feature} must own its copy`).toContain('copy.en.js')
      expect(files, `${feature} must carry its Welsh copy`).toContain(
        'copy.cy.js'
      )
      expect(files, `${feature} must test its copy`).toContain('copy.test.js')
    }
  )

  it.each(setFeatureIds)(
    'Should keep %s free of copy files at the feature root',
    (feature) => {
      expect(
        filesOf(feature).filter((file) =>
          /^copy\.(en|cy|test)\.js$/.test(file)
        ),
        `${feature} must keep its copy files in copy/`
      ).toEqual([])
    }
  )

  it.each(featuresWithTemplates)(
    'Should keep every %s copy leaf a non-empty string or copy function',
    async (feature) => {
      const { copy } = await import(
        path.join(featureFolderOf(feature), 'copy', 'copy.en.js')
      )
      for (const { path: leafPath, value } of leaves(copy)) {
        expect(isCopyLeaf(value), `${feature}: ${leafPath} must be copy`).toBe(
          true
        )
      }
    }
  )
})

describe('copy convention — shared chrome', () => {
  it('Should carry the chrome namespaces in the shared module', () => {
    expect(Object.keys(sharedCopy)).toEqual(
      expect.arrayContaining([
        'layout',
        'unauthorised',
        'errorSummary',
        'recoverableError',
        'errorPage',
        'saveActions',
        'journeyStrip'
      ])
    )
  })

  it('Should carry the footer meta-link labels the layout renders', () => {
    expect(sharedCopy.layout.footer).toEqual({
      privacy: 'Privacy',
      cookies: 'Cookies',
      accessibility: 'Accessibility statement'
    })
  })

  it('Should keep every shared and validator-default leaf valid copy', () => {
    for (const { path: leafPath, value } of [
      ...leaves(sharedCopy),
      ...leaves(validatorDefaults)
    ]) {
      expect(isCopyLeaf(value), `${leafPath} must be copy`).toBe(true)
    }
  })
})
