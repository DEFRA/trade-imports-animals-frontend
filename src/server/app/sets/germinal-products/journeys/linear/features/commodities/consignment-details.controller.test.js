import {
  withGerminalOriginSaved,
  useGerminalProductsSet
} from '../../../../test-support.js'
import { SET_ID } from '../../../../set.js'
import { describe, expect, it } from 'vitest'

import {
  driveHandler,
  expectRemovalRefusedLogged,
  getHandlerOf,
  loggedBackendRefusal,
  postHandlerOf,
  refusingSaves,
  expectOneSaveFallbackLogged,
  useStubbedJourney
} from '../../../../../../engine/test-support.js'
import { HTTP_STATUS_BAD_REQUEST } from '../../../../../../lib/http-status.js'
import { pagePath } from '../../../../../../shared/paths.js'
import { copy as sharedCopy } from '../../../../../../shared/copy.en.js'
import { withTrail } from '../../../../../../shared/kit.js'
import { lineKey } from './search/selection/line-key.js'
import {
  fieldsRenderedFor,
  questionRenderedFor,
  valueRenderedFor
} from './consignment-details/test-support.js'
import { dispatchPages } from '../index.js'

import * as consignmentDetails from './consignment-details.controller.js'
import { copy } from './copy/copy.en.js'
import { BOS_TAURUS_ROW } from './test-support.js'

const get = getHandlerOf(consignmentDetails)
const post = postHandlerOf(consignmentDetails)

const BUBALUS_ROW = {
  commodityCode: BOS_TAURUS_ROW.commodityCode,
  speciesLatinName: 'Bubalus bubalis',
  speciesCommonName: 'Water Buffalo'
}

const EMBRYO_ROW = {
  commodityCode: '05119985',
  speciesLatinName: 'Equus caballus',
  speciesCommonName: 'Horse'
}

const seedTwoSpeciesOfOneCommodity = (lines = {}) =>
  withGerminalOriginSaved({
    commodityLines: [
      { ...BOS_TAURUS_ROW, ...lines.first },
      { ...BUBALUS_ROW, ...lines.second }
    ]
  })

const validPayload = {
  'quantity-0': '40',
  'quantity-1': '7'
}

const afterSavingOpensIdentification = (journeyId) =>
  withTrail(pagePath(journeyId, 'commodities/identification'), [
    'consignment-details'
  ])

const quantityQuestion = { name: 'quantity' }
const numberOfPackagesQuestion = { name: 'numberOfPackages' }
const totalGrossWeightQuestion = { name: 'totalGrossWeight' }

const linesOf = ({ view }) =>
  view.context.groups.flatMap((group) => group.lines)

const summaryOf = ({ view }) =>
  view.context.errorSummary.errorList.map(({ text, href }) => [text, href])

useGerminalProductsSet()
useStubbedJourney(SET_ID, dispatchPages)

describe('GET consignment-details — what the germinal page asks', () => {
  it('Should ask each species its quantity first, then its packages, then its total gross weight', async () => {
    const result = await driveHandler(get, {
      seed: seedTwoSpeciesOfOneCommodity()
    })

    expect(linesOf(result).map(fieldsRenderedFor)).toEqual([
      ['quantity-0', 'numberOfPackages-0', 'totalGrossWeight-0'],
      ['quantity-1', 'numberOfPackages-1', 'totalGrossWeight-1']
    ])
  })

  it('Should label the quantity without a hint and the weight with a kg suffix', async () => {
    const [line] = linesOf(
      await driveHandler(get, { seed: seedTwoSpeciesOfOneCommodity() })
    )
    expect(questionRenderedFor(line, quantityQuestion)).not.toHaveProperty(
      'hint'
    )
    expect(questionRenderedFor(line, quantityQuestion)).not.toHaveProperty(
      'suffix'
    )
    expect(questionRenderedFor(line, quantityQuestion).label).toBe(
      'Quantity (unit/pieces)'
    )
    expect(
      questionRenderedFor(line, numberOfPackagesQuestion)
    ).not.toHaveProperty('hint')
    expect(questionRenderedFor(line, numberOfPackagesQuestion).label).toBe(
      'Number of packages'
    )
    expect(questionRenderedFor(line, totalGrossWeightQuestion)).toMatchObject({
      label: 'Total gross weight',
      suffix: 'kg'
    })
  })

  it('Should ask one Temperature question for the page offering Ambient, Chilled and Frozen in that order', async () => {
    const result = await driveHandler(get, {
      seed: seedTwoSpeciesOfOneCommodity()
    })

    expect(result.view.context.temperature).toEqual(
      expect.objectContaining({
        name: 'temperature',
        legend: 'Temperature',
        hint: 'How the products will be stored.',
        items: [
          { value: 'ambient', text: 'Ambient', checked: false },
          { value: 'chilled', text: 'Chilled', checked: false },
          { value: 'frozen', text: 'Frozen', checked: false }
        ]
      })
    )
  })

  it('Should show one Selected commodities row for a commodity, listing both chosen species', async () => {
    const result = await driveHandler(get, {
      seed: seedTwoSpeciesOfOneCommodity()
    })

    expect(result.view.context.selectedRows).toEqual([
      expect.objectContaining({
        code: '05111000',
        labels: [
          'Bos taurus (Domestic Cattle)',
          'Bubalus bubalis (Water Buffalo)'
        ],
        removeAction: 'remove:05111000'
      })
    ])
  })

  it('Should head the commodity group with its code and each chosen species with its own heading', async () => {
    const result = await driveHandler(get, {
      seed: seedTwoSpeciesOfOneCommodity()
    })

    expect(
      result.view.context.groups.map(({ heading, lines }) => [
        heading,
        lines.map(({ label }) => label)
      ])
    ).toEqual([
      [
        '05111000',
        ['Bos taurus (Domestic Cattle)', 'Bubalus bubalis (Water Buffalo)']
      ]
    ])
  })

  it('Should show the saved quantity, packages, weight and temperature again', async () => {
    const result = await driveHandler(get, {
      seed: {
        ...seedTwoSpeciesOfOneCommodity({
          first: {
            quantity: '40',
            numberOfPackages: '2',
            totalGrossWeight: '24.50'
          }
        }),
        temperature: 'chilled'
      }
    })

    const [line] = linesOf(result)
    expect(valueRenderedFor(line, quantityQuestion)).toBe('40')
    expect(valueRenderedFor(line, numberOfPackagesQuestion)).toBe('2')
    expect(valueRenderedFor(line, totalGrossWeightQuestion)).toBe('24.50')
    expect(
      result.view.context.temperature.items.find(({ checked }) => checked).value
    ).toBe('chilled')
  })

  it('Should ask the packages question of a semen line and of an embryo line', async () => {
    const result = await driveHandler(get, {
      seed: withGerminalOriginSaved({
        commodityLines: [BOS_TAURUS_ROW, EMBRYO_ROW]
      })
    })

    expect(linesOf(result).map(fieldsRenderedFor)).toEqual([
      ['quantity-0', 'numberOfPackages-0', 'totalGrossWeight-0'],
      ['quantity-1', 'numberOfPackages-1', 'totalGrossWeight-1']
    ])
  })
})

describe('POST consignment-details — the quantity check', () => {
  it.each([
    ['', copy.consignmentDetails.errors.quantityRequired],
    ['x', copy.consignmentDetails.errors.quantityWholeNumber],
    ['0', copy.consignmentDetails.errors.quantityWholeNumber],
    ['1001', copy.consignmentDetails.errors.quantityAboveMax]
  ])(
    'Should refuse a quantity of %j with its message against that species',
    async (quantity, message) => {
      const result = await driveHandler(post, {
        seed: seedTwoSpeciesOfOneCommodity(),
        payload: { ...validPayload, 'quantity-1': quantity }
      })

      expect(result.view.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
      expect(result.view.context.errors).toEqual({ 'quantity-1': message })
      expect(valueRenderedFor(linesOf(result)[1], quantityQuestion)).toBe(
        quantity
      )
      expect(result.after).toEqual(result.before)
      expect(result.logger.entries).toEqual([])
    }
  )

  it('Should save a quantity of 1,000', async () => {
    const result = await driveHandler(post, {
      seed: seedTwoSpeciesOfOneCommodity(),
      payload: { ...validPayload, 'quantity-0': '1000' }
    })

    expect(result.response.redirect).toBeDefined()
    expect(result.after.commodityLines[0].quantity).toBe('1000')
  })
})

describe('POST consignment-details — the number of packages check', () => {
  it.each([
    ['x', copy.consignmentDetails.errors.packagesWholeNumber],
    ['0', copy.consignmentDetails.errors.packagesWholeNumber],
    ['2147483648', copy.consignmentDetails.errors.packagesAboveMax]
  ])(
    'Should refuse %j packages with its message against that species',
    async (packages, message) => {
      const result = await driveHandler(post, {
        seed: seedTwoSpeciesOfOneCommodity(),
        payload: { ...validPayload, 'numberOfPackages-0': packages }
      })

      expect(result.view.context.errors).toEqual({
        'numberOfPackages-0': message
      })
      expect(result.after).toEqual(result.before)
    }
  )

  it('Should save a blank number of packages', async () => {
    const result = await driveHandler(post, {
      seed: seedTwoSpeciesOfOneCommodity(),
      payload: { ...validPayload, 'numberOfPackages-0': '' }
    })

    expect(result.response.redirect).toBeDefined()
  })
})

describe('POST consignment-details — the total gross weight check', () => {
  const errors = copy.consignmentDetails.errors

  it.each([
    ['abc', errors.totalGrossWeightInvalid],
    ['0', errors.totalGrossWeightInvalid],
    ['1000.01', errors.totalGrossWeightAboveMax],
    ['1.555', errors.totalGrossWeightDecimalPlaces]
  ])(
    'Should refuse a weight of %j with its message, keeping what was typed',
    async (weight, message) => {
      const result = await driveHandler(post, {
        seed: seedTwoSpeciesOfOneCommodity(),
        payload: { ...validPayload, 'totalGrossWeight-1': weight }
      })

      expect(result.view.context.errors).toEqual({
        'totalGrossWeight-1': message
      })
      expect(
        valueRenderedFor(linesOf(result)[1], totalGrossWeightQuestion)
      ).toBe(weight)
      expect(result.after).toEqual(result.before)
    }
  )

  it.each(['12.5', '24.50', '1000', ''])(
    'Should save a weight of %j as typed',
    async (weight) => {
      const result = await driveHandler(post, {
        seed: seedTwoSpeciesOfOneCommodity(),
        payload: { ...validPayload, 'totalGrossWeight-0': weight }
      })

      expect(result.response.redirect).toBeDefined()
      expect(result.after.commodityLines[0].totalGrossWeight).toBe(weight)
    }
  )

  it('Should save a weight with spaces around it without them', async () => {
    const result = await driveHandler(post, {
      seed: seedTwoSpeciesOfOneCommodity(),
      payload: { ...validPayload, 'totalGrossWeight-0': ' 24.50 ' }
    })

    expect(result.after.commodityLines[0].totalGrossWeight).toBe('24.50')
  })
})

describe('POST consignment-details — the error summary', () => {
  const everyQuestionWrongOnBothSpecies = {
    'quantity-0': 'x',
    'quantity-1': '',
    'numberOfPackages-0': 'x',
    'numberOfPackages-1': '0',
    'totalGrossWeight-0': 'abc',
    'totalGrossWeight-1': '1.555'
  }

  it('Should list every quantity error, then every packages error, then every weight error, each linking to its own field', async () => {
    const result = await driveHandler(post, {
      seed: seedTwoSpeciesOfOneCommodity(),
      payload: everyQuestionWrongOnBothSpecies
    })

    const errors = copy.consignmentDetails.errors
    expect(summaryOf(result)).toEqual([
      [errors.quantityWholeNumber, '#quantity-0'],
      [errors.quantityRequired, '#quantity-1'],
      [errors.packagesWholeNumber, '#numberOfPackages-0'],
      [errors.packagesWholeNumber, '#numberOfPackages-1'],
      [errors.totalGrossWeightInvalid, '#totalGrossWeight-0'],
      [errors.totalGrossWeightDecimalPlaces, '#totalGrossWeight-1']
    ])
  })

  it.each(['', 'frozen'])(
    'Should list only quantity, packages and weight messages when the temperature is %j',
    async (temperature) => {
      const result = await driveHandler(post, {
        seed: seedTwoSpeciesOfOneCommodity(),
        payload: { ...everyQuestionWrongOnBothSpecies, temperature }
      })

      expect(Object.keys(result.view.context.errors).toSorted()).toEqual(
        Object.keys(everyQuestionWrongOnBothSpecies).toSorted()
      )
    }
  )
})

describe('POST consignment-details — a refused answer against its field', () => {
  const errors = copy.consignmentDetails.errors

  it.each([
    ['quantity', 1, '', errors.quantityRequired],
    ['quantity', 1, 'x', errors.quantityWholeNumber],
    ['quantity', 1, '0', errors.quantityWholeNumber],
    ['quantity', 1, '1001', errors.quantityAboveMax],
    ['numberOfPackages', 0, 'x', errors.packagesWholeNumber],
    ['numberOfPackages', 0, '0', errors.packagesWholeNumber],
    ['numberOfPackages', 0, '2147483648', errors.packagesAboveMax],
    ['totalGrossWeight', 1, 'abc', errors.totalGrossWeightInvalid],
    ['totalGrossWeight', 1, '0', errors.totalGrossWeightInvalid],
    ['totalGrossWeight', 1, '1000.01', errors.totalGrossWeightAboveMax],
    ['totalGrossWeight', 1, '1.555', errors.totalGrossWeightDecimalPlaces]
  ])(
    'Should refuse a %s on line %i of %j under There is a problem, linking to that field and showing the message on it with what was typed',
    async (name, lineIndex, typed, message) => {
      const field = `${name}-${lineIndex}`
      const result = await driveHandler(post, {
        seed: seedTwoSpeciesOfOneCommodity(),
        payload: { ...validPayload, [field]: typed }
      })

      const question = questionRenderedFor(linesOf(result)[lineIndex], {
        name
      })
      expect(result.view.context.errorSummary.titleText).toBe(
        sharedCopy.errorSummary.title
      )
      expect(summaryOf(result)).toEqual([[message, `#${field}`]])
      expect(question.error).toBe(message)
      expect(question.value).toBe(typed)
    }
  )
})

describe('POST consignment-details — a valid save', () => {
  it('Should save with no temperature and blank packages and weight, then open the Identification details page', async () => {
    const result = await driveHandler(post, {
      seed: seedTwoSpeciesOfOneCommodity(),
      payload: validPayload
    })

    expect(result.response.redirect).toBe(
      afterSavingOpensIdentification(result.journeyId)
    )
    expect(result.after.commodityLines.map(({ quantity }) => quantity)).toEqual(
      ['40', '7']
    )
  })

  it('Should store the quantity, packages and weight on each species and the one temperature answer', async () => {
    const result = await driveHandler(post, {
      seed: seedTwoSpeciesOfOneCommodity(),
      payload: {
        ...validPayload,
        'numberOfPackages-0': '2',
        'totalGrossWeight-0': '24.50',
        temperature: 'chilled'
      }
    })

    expect(result.after.commodityLines[0]).toMatchObject({
      quantity: '40',
      numberOfPackages: '2',
      totalGrossWeight: '24.50'
    })
    expect(result.after.temperature).toBe('chilled')
  })

  it('Should store no temperature when the posted temperature is not one of the offered options', async () => {
    const result = await driveHandler(post, {
      seed: seedTwoSpeciesOfOneCommodity(),
      payload: { ...validPayload, temperature: 'bogus' }
    })

    expect(result.response.redirect).toBe(
      afterSavingOpensIdentification(result.journeyId)
    )
    expect(result.after.temperature).toBe('')
    expect(
      result.after.commodityLines.every(({ temperature }) => !temperature)
    ).toBe(true)
    expect(result.view).toBeUndefined()
  })

  it('Should re-render at 500 keeping the typed answers and log the save fallback once when the save fails', async () => {
    const result = await driveHandler(post, {
      seed: seedTwoSpeciesOfOneCommodity(),
      payload: validPayload,
      startingFrom: [refusingSaves(loggedBackendRefusal('save answers'))]
    })

    expect(result.response.statusCode).toBe(500)
    expect(result.view.context.recoverableError).toBe(true)
    expect(valueRenderedFor(linesOf(result)[0], quantityQuestion)).toBe('40')
    expectOneSaveFallbackLogged(result.logger, { journeyId: result.journeyId })
  })
})

describe('POST consignment-details — removals', () => {
  it('Should refuse a removal of one species, since a commodity never lists its species individually', async () => {
    const seed = seedTwoSpeciesOfOneCommodity()
    const result = await driveHandler(post, {
      seed,
      payload: { action: `remove-species:${lineKey(BOS_TAURUS_ROW)}` }
    })

    expect(result.response.isBoom).toBe(true)
    expect(result.response.output.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
    expectRemovalRefusedLogged(result, {
      reason: 'no-species-for-key',
      key: lineKey(BOS_TAURUS_ROW),
      commodityCode: BOS_TAURUS_ROW.commodityCode
    })
    expect(result.after).toEqual(result.before)
  })

  it('Should return to What are you importing? when the last commodity is removed', async () => {
    const result = await driveHandler(post, {
      seed: seedTwoSpeciesOfOneCommodity(),
      payload: { action: 'remove:05111000' }
    })

    expect(result.response.redirect).toBe(
      withTrail(pagePath(result.journeyId, 'commodities'), [])
    )
  })
})

describe('germinal Commodity details stored reading', () => {
  const storedErrorsOf = async (commodityLines) =>
    (await consignmentDetails.meta.validation.onStored({ commodityLines }))
      .errors

  it('Should report no error for a stored line holding no quantity, while the same blank refuses a submit', async () => {
    expect(await storedErrorsOf([BOS_TAURUS_ROW])).toEqual({})

    const submitted = await driveHandler(post, {
      seed: { commodityLines: [BOS_TAURUS_ROW] },
      payload: { 'quantity-0': '' }
    })
    expect(submitted.view.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
  })

  it('Should report the whole-number message for a stored quantity of 0', async () => {
    expect(
      await storedErrorsOf([{ ...BOS_TAURUS_ROW, quantity: '0' }])
    ).toEqual({
      'quantity-0': copy.consignmentDetails.errors.quantityWholeNumber
    })
  })

  it.each([
    ['numberOfPackages', copy.consignmentDetails.errors.packagesWholeNumber],
    ['totalGrossWeight', copy.consignmentDetails.errors.totalGrossWeightInvalid]
  ])('Should report the %s rule for a stored 0', async (answer, text) => {
    expect(
      await storedErrorsOf([
        { ...BOS_TAURUS_ROW, quantity: '4', [answer]: '0' }
      ])
    ).toEqual({ [`${answer}-0`]: text })
  })

  it('Should report no error for a valid stored line', async () => {
    expect(
      await storedErrorsOf([
        {
          ...BOS_TAURUS_ROW,
          quantity: '4',
          numberOfPackages: '2',
          totalGrossWeight: '12.5'
        }
      ])
    ).toEqual({})
  })
})

describe('POST consignment-details — Save and return to overview', () => {
  const refusedAnswers = {
    'quantity-0': '',
    'quantity-1': '3',
    'totalGrossWeight-0': '0',
    'totalGrossWeight-1': '1001'
  }

  it('Should show the same errors in the same order as Save and continue, keep what was typed and save nothing', async () => {
    const seed = seedTwoSpeciesOfOneCommodity()
    const continued = await driveHandler(post, {
      seed,
      payload: refusedAnswers
    })
    const returned = await driveHandler(post, {
      seed,
      payload: { ...refusedAnswers, exit: 'hub' }
    })

    expect(returned.response.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
    expect(summaryOf(returned)).toEqual(summaryOf(continued))
    expect(summaryOf(returned).map(([text]) => text)).toEqual([
      copy.consignmentDetails.errors.quantityRequired,
      copy.consignmentDetails.errors.totalGrossWeightInvalid,
      copy.consignmentDetails.errors.totalGrossWeightAboveMax
    ])
    const [firstLine, secondLine] = linesOf(returned)
    expect(valueRenderedFor(firstLine, quantityQuestion)).toBe('')
    expect(valueRenderedFor(firstLine, totalGrossWeightQuestion)).toBe('0')
    expect(valueRenderedFor(secondLine, quantityQuestion)).toBe('3')
    expect(valueRenderedFor(secondLine, totalGrossWeightQuestion)).toBe('1001')
    expect(returned.after.commodityLines).toEqual(seed.commodityLines)
  })
})
