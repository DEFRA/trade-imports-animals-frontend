import { readdirSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

import { featureFolderOf, setFeatureIds } from './set-features-test-support.js'
import { leaves, isCopyLeaf } from './shared/copy-leaves.js'
import { copyFor } from './shared/copy.js'
import {
  copy as sharedEn,
  validatorDefaults as validatorDefaultsEn
} from './shared/copy.en.js'
import {
  copy as sharedCy,
  validatorDefaults as validatorDefaultsCy
} from './shared/copy.cy.js'
import { copy as dashboardEn } from './sets/live-animals/journeys/linear/features/dashboard/copy/copy.en.js'
import { copy as dashboardCy } from './sets/live-animals/journeys/linear/features/dashboard/copy/copy.cy.js'
import { copy as sectionCaptionsEn } from './sets/live-animals/journeys/linear/flow/section-captions/copy/copy.en.js'
import { copy as sectionCaptionsCy } from './sets/live-animals/journeys/linear/flow/section-captions/copy/copy.cy.js'
import { copy as germinalSectionCaptionsEn } from './sets/germinal-products/journeys/linear/flow/section-captions/copy/copy.en.js'
import { copy as germinalSectionCaptionsCy } from './sets/germinal-products/journeys/linear/flow/section-captions/copy/copy.cy.js'
import { copy as stripLabelEn } from './sets/germinal-products/journeys/linear/flow/strip-label/copy/copy.en.js'
import { copy as stripLabelCy } from './sets/germinal-products/journeys/linear/flow/strip-label/copy/copy.cy.js'

const featuresWithCopy = setFeatureIds.filter((setFeature) => {
  const folder = featureFolderOf(setFeature)
  return (
    readdirSync(folder).includes('copy') &&
    readdirSync(path.join(folder, 'copy')).includes('copy.en.js')
  )
})

// String leaves that may legitimately be byte-identical across en and cy
// (proper nouns, codes, reference formats). Keyed `${module}:${path}` —
// every addition must be justified here.
// - transporters.guidance.linkHref is a gov.uk URL, identical in both locales.
// - search.help.lookupHref is the Trade Tariff gov.uk URL, likewise.
// - documents.guidance.additional.linkHref is the IPAFFS guidance gov.uk URL,
//   likewise.
// - layout.govukSuffix is the GOV.UK brand word that closes every page title;
//   the Welsh GOV.UK carries the same name.
// - confirmation.help.importsEmail is an email address, identical in both
//   locales.
// - cph-number.help.whereToFindHref is the county parish holding gov.uk
//   guidance URL, likewise.
// - totalGrossWeight.suffix is the kilogram unit symbol, the same in both
//   locales.
const IDENTICAL_ALLOWLIST = new Set([
  'live-animals/confirmation:help.importsEmail',
  'germinal-products/confirmation:help.importsEmail',
  'shared:layout.govukSuffix',
  'live-animals/documents:guidance.additional.linkHref',
  'live-animals/transport:transporters.guidance.linkHref',
  'germinal-products/documents:guidance.additional.linkHref',
  'germinal-products/transport:transporters.guidance.linkHref',
  'live-animals/commodities:search.help.lookupHref',
  'germinal-products/commodities:search.help.lookupHref',
  'live-animals/cph-number:help.whereToFindHref',
  'germinal-products/commodities:consignmentDetails.totalGrossWeight.suffix'
])

const kindOf = (value) => (typeof value === 'function' ? 'function' : 'string')

const modulePairs = async () => {
  const pairs = await Promise.all(
    featuresWithCopy.map(async (feature) => {
      const copyFolder = path.join(featureFolderOf(feature), 'copy')
      const { copy: en } = await import(path.join(copyFolder, 'copy.en.js'))
      const { copy: cy } = await import(path.join(copyFolder, 'copy.cy.js'))
      return { name: feature, en, cy }
    })
  )
  return [
    ...pairs,
    { name: 'shared', en: sharedEn, cy: sharedCy },
    {
      name: 'shared.validatorDefaults',
      en: validatorDefaultsEn,
      cy: validatorDefaultsCy
    },
    // Journey chrome rather than a feature, so the scan above cannot find it:
    // the section captions live beside the journey's flow data.
    {
      name: 'live-animals.flow.section-captions',
      en: sectionCaptionsEn,
      cy: sectionCaptionsCy
    },
    {
      name: 'germinal-products.flow.section-captions',
      en: germinalSectionCaptionsEn,
      cy: germinalSectionCaptionsCy
    },
    {
      name: 'germinal-products.flow.strip-label',
      en: stripLabelEn,
      cy: stripLabelCy
    }
  ]
}

describe('copy parity — cy mirrors en structurally', () => {
  it('Should find the copy module pairs', () => {
    expect(featuresWithCopy.length).toBeGreaterThan(0)
  })

  it('Should give cy the same paths, leaf kinds and function arities as en', async () => {
    for (const { name, en, cy } of await modulePairs()) {
      const enLeaves = new Map(
        leaves(en).map((leaf) => [leaf.path, leaf.value])
      )
      const cyLeaves = new Map(
        leaves(cy).map((leaf) => [leaf.path, leaf.value])
      )
      expect(
        [...cyLeaves.keys()].sort(),
        `${name}: cy paths must equal en paths`
      ).toEqual([...enLeaves.keys()].sort())
      for (const [leafPath, enValue] of enLeaves) {
        const cyValue = cyLeaves.get(leafPath)
        expect(
          kindOf(cyValue),
          `${name}: ${leafPath} leaf kind must match`
        ).toBe(kindOf(enValue))
        if (typeof enValue === 'function') {
          expect(
            cyValue.length,
            `${name}: ${leafPath} function arity must match`
          ).toBe(enValue.length)
        }
      }
    }
  })

  it('Should keep every cy leaf valid copy', async () => {
    for (const { name, cy } of await modulePairs()) {
      for (const { path: leafPath, value } of leaves(cy)) {
        expect(isCopyLeaf(value), `${name}: ${leafPath} must be copy`).toBe(
          true
        )
      }
    }
  })

  it('Should translate every string leaf unless allowlisted as identical', async () => {
    for (const { name, en, cy } of await modulePairs()) {
      const cyLeaves = new Map(
        leaves(cy).map((leaf) => [leaf.path, leaf.value])
      )
      for (const { path: leafPath, value: enValue } of leaves(en)) {
        if (
          typeof enValue !== 'string' ||
          IDENTICAL_ALLOWLIST.has(`${name}:${leafPath}`)
        ) {
          continue
        }
        expect(
          cyLeaves.get(leafPath),
          `${name}: ${leafPath} must be translated (or allowlisted)`
        ).not.toBe(enValue)
      }
    }
  })

  it('Should keep every {placeholder} of an en string leaf in its cy leaf', async () => {
    const placeholdersIn = (text) => (text.match(/\{\w+\}/g) ?? []).sort()

    for (const { name, en, cy } of await modulePairs()) {
      const cyLeaves = new Map(
        leaves(cy).map((leaf) => [leaf.path, leaf.value])
      )
      for (const { path: leafPath, value: enValue } of leaves(en)) {
        if (typeof enValue !== 'string') {
          continue
        }
        expect(
          placeholdersIn(cyLeaves.get(leafPath)),
          `${name}: ${leafPath} placeholders must match en`
        ).toEqual(placeholdersIn(enValue))
      }
    }
  })
})

describe('copy parity — the locale seam resolves cy', () => {
  it('Should resolve the cy module and interpolate through it', () => {
    const copy = copyFor({ en: dashboardEn, cy: dashboardCy }, 'cy')
    expect(copy).toBe(dashboardCy)
    expect(copy.actionHidden('GBN-1')).toBe('hysbysiad GBN-1')
  })

  it('Should fall back to en for an unknown locale', () => {
    expect(copyFor({ en: dashboardEn, cy: dashboardCy }, 'fr')).toBe(
      dashboardEn
    )
  })
})
