import { REVIEW_SLUG } from '../check-answers/page.js'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import {
  HTTP_STATUS_BAD_REQUEST,
  HTTP_STATUS_INTERNAL_SERVER_ERROR
} from '../../../../../../lib/http-status.js'
import { dashboardPath, pagePath } from '../../../../../../shared/paths.js'
import { withTrail } from '../../../../../../shared/kit.js'
import {
  authenticatedCredentials,
  driveHandler,
  journeyLineLogged,
  expectOneLogged,
  loggedBackendRefusal,
  refusingSaves,
  resetMocksAndConfigAfterTests,
  reviewChangeLinkQuery,
  useStubbedJourney,
  withFlowOnlyAnswers
} from '../../../../../../engine/test-support.js'
import {
  addressBookAnswering,
  addressBookPage
} from '../../../../../../engine/address-book-test-support.js'
import { flowOnlyAnswersCookie } from '../../../../../../engine/persistence/session.js'
import {
  COMMERCIAL,
  PRIVATE,
  addedTransporters,
  parties
} from '../../../../../../services/transporters/index.js'
import {
  createTransporter,
  forgetStubTransporters
} from '../../../../../../services/transporters/stub/index.js'
import { FELIS_CATUS_ROW } from '../commodities/search/test-support.js'
import { transporterAddPage } from './page.js'
import { OWN_TRANSPORTER_TYPE_REDIRECT_MESSAGE } from './own-transporter-type.js'
import {
  CANCEL_ACTION,
  CANCEL_LOG_MESSAGE
} from './transporter-details-save.js'
import { TRANSPORTER_ADD_IN_PROGRESS } from './transporter-add-session.js'
import { transporterAnswer } from './transporters/transporter-record.js'
import {
  PHONE_WITH_EVERY_ALLOWED_SYMBOL,
  PHONE_WITH_LETTERS
} from './fit/test-support.js'

export const transitAppliesSeed = Object.freeze({
  countryOfOrigin: 'FR',
  commodityLines: [FELIS_CATUS_ROW],
  meansOfTransport: 'ROAD_VEHICLE'
})

export const transitAppliesSeedWithout = (answerName, overrides = {}) => {
  const answers = { ...transitAppliesSeed, ...overrides }
  delete answers[answerName]
  return answers
}

export const addedTransportersOf = (organisationId) =>
  addedTransporters(organisationId)

export const seedOrganisationTransporter = (organisationId, wireTransporter) =>
  createTransporter(organisationId, wireTransporter)

export const forgetAddedTransportersAroundEachTest = () => {
  beforeEach(forgetStubTransporters)
  afterEach(forgetStubTransporters)
}

export const expectRedirectToTransporterTypeQuestion = (response, journeyId) =>
  expect(response).toEqual({
    redirect: pagePath(journeyId, transporterAddPage.slug)
  })

const otherTransporterTypeTo = (ownType) =>
  ownType === COMMERCIAL ? PRIVATE : COMMERCIAL

export const itOpensOnlyForOwnTransporterType = ({
  setId,
  dispatchPages,
  getHandler,
  postHandler,
  ownType,
  answerKey,
  payload
}) => {
  const otherType = otherTransporterTypeTo(ownType)
  const redirectLoggedWith = (journeyId, storedTransporterType) =>
    journeyLineLogged({
      level: 'info',
      message: OWN_TRANSPORTER_TYPE_REDIRECT_MESSAGE,
      journeyId,
      reason: 'not-own-transporter-type',
      transporterType: ownType,
      storedTransporterType
    })

  describe.each([
    {
      label: `the ${otherType} type stored`,
      seed: { transporterType: otherType }
    },
    { label: 'no type stored', seed: {} }
  ])(`the ${ownType} form opens only for its own type — $label`, ({ seed }) => {
    useStubbedJourney(setId, dispatchPages)

    it('Should redirect the GET to the type question, logging once', async () => {
      const result = await driveHandler(getHandler, { seed })

      expectRedirectToTransporterTypeQuestion(result.response, result.journeyId)
      expectOneLogged(
        result.logger,
        redirectLoggedWith(result.journeyId, seed.transporterType ?? 'none')
      )
    })

    it('Should redirect the POST to the type question, saving nothing and logging once', async () => {
      const result = await driveHandler(postHandler, { seed, payload })

      expectRedirectToTransporterTypeQuestion(result.response, result.journeyId)
      expect(result.after[answerKey]).toBeUndefined()
      expectOneLogged(
        result.logger,
        redirectLoggedWith(result.journeyId, seed.transporterType ?? 'none')
      )
    })
  })
}

const CANCEL_PAYLOAD = Object.freeze({ action: CANCEL_ACTION })

export const itCancelsTheAddForEveryStoredType = ({
  setId,
  dispatchPages,
  postHandler,
  transporterType
}) => {
  const otherType = otherTransporterTypeTo(transporterType)

  describe.each([
    { label: 'the form’s own type stored', seed: { transporterType } },
    { label: 'the other type stored', seed: { transporterType: otherType } },
    { label: 'no type stored', seed: {} }
  ])(`cancelling the ${transporterType} form — $label`, ({ seed }) => {
    useStubbedJourney(setId, dispatchPages)
    forgetAddedTransportersAroundEachTest()

    it('Should add no transporter, commit nothing, show no error and redirect to the dashboard, logging once', async () => {
      const result = await driveHandler(postHandler, {
        seed,
        payload: CANCEL_PAYLOAD
      })

      expect(result.view).toBeUndefined()
      expect(result.response).toEqual({ redirect: dashboardPath() })
      expect(result.after).toEqual(result.before)
      expect(
        await addedTransportersOf(authenticatedCredentials.organisationId)
      ).toHaveLength(0)
      expectOneLogged(
        result.logger,
        journeyLineLogged({
          level: 'info',
          message: CANCEL_LOG_MESSAGE,
          journeyId: result.journeyId,
          reason: 'cancelled',
          transporterType
        })
      )
    })
  })
}

export const itRemembersAndShowsARefusedSavesValues = ({
  setId,
  dispatchPages,
  getHandler,
  postHandler,
  transporterType,
  refusedPayload,
  enteredValues,
  completePayload,
  savedSeed
}) => {
  describe(`a refused ${transporterType} save remembers what was entered and shows it again`, () => {
    useStubbedJourney(setId, dispatchPages)

    it('Should remember the entered values under the form’s own type', async () => {
      const result = await driveHandler(postHandler, {
        seed: { transporterType },
        payload: refusedPayload
      })

      expect(
        result.cookies[flowOnlyAnswersCookie()][result.journeyId][
          TRANSPORTER_ADD_IN_PROGRESS
        ][transporterType]
      ).toEqual(enteredValues)
    })

    it('Should clear the entered transporter once a complete record is saved', async () => {
      const result = await driveHandler(postHandler, {
        seed: { transporterType },
        payload: completePayload,
        startingFrom: [
          withFlowOnlyAnswers({
            [TRANSPORTER_ADD_IN_PROGRESS]: { [transporterType]: enteredValues }
          })
        ]
      })

      expect(
        result.cookies[flowOnlyAnswersCookie()][result.journeyId][
          TRANSPORTER_ADD_IN_PROGRESS
        ]
      ).toEqual({})
    })

    it('Should show the entered transporter instead of the saved answer', async () => {
      const result = await driveHandler(getHandler, {
        seed: { transporterType, ...savedSeed },
        startingFrom: [
          withFlowOnlyAnswers({
            [TRANSPORTER_ADD_IN_PROGRESS]: { [transporterType]: enteredValues }
          })
        ]
      })

      expect(result.view.context.values).toEqual(enteredValues)
    })
  })
}

export const itCarriesTheTrailOnASaveFromAChangeLink = ({
  setId,
  dispatchPages,
  postHandler,
  transporterType,
  payload
}) => {
  describe(`saving the ${transporterType} form from a Change link`, () => {
    useStubbedJourney(setId, dispatchPages)

    it('Should go to the transporter list carrying the trail', async () => {
      const result = await driveHandler(postHandler, {
        seed: { transporterType },
        payload,
        startingFrom: [{ query: reviewChangeLinkQuery() }]
      })

      expect(result.response).toEqual({
        redirect: withTrail(pagePath(result.journeyId, 'transporters'), [
          REVIEW_SLUG
        ])
      })
    })
  })
}

export const expectRecoverableSaveFailureKeepingValues = (
  response,
  values,
  { keptIn = (context) => context.values } = {}
) => {
  expect(response.statusCode).toBe(HTTP_STATUS_INTERNAL_SERVER_ERROR)
  expect(response.context.recoverableError).toBe(true)
  expect(keptIn(response.context)).toEqual(values)
}

export const typedInCommercialTransporterPayload = Object.freeze({
  approvalNumber: 'UK/BELF/T2/00104115',
  nameOrOrganisationName: 'Lough Neagh Livestock Ltd',
  addressLine1: '4 Quay Road',
  addressLine2: '',
  townOrCity: 'Belfast',
  county: 'County Antrim',
  postcode: 'BT1 3LG',
  country: 'Northern Ireland',
  email: 'movements@lough-neagh.example.com',
  phone: '+44 28 9000 0111'
})

export const typedInPrivateTransporterPayload = Object.freeze({
  nameOrOrganisationName: 'Jean Dupont',
  addressLine1: '12 Rue des Fermes',
  addressLine2: '',
  townOrCity: 'Amiens',
  county: '',
  postcode: '80000',
  country: 'France',
  phone: '+33 3 22 55 01 44',
  email: 'jean.dupont@example.fr'
})

export const itChecksThePhoneNumberCharacters = ({
  setId,
  dispatchPages,
  postHandler,
  transporterType,
  answerKey,
  seed,
  payload,
  phoneFormatError
}) => {
  describe(`the ${transporterType} form’s phone number characters`, () => {
    useStubbedJourney(setId, dispatchPages)
    forgetAddedTransportersAroundEachTest()

    it('Should refuse a phone number holding letters with the format message at 400 and save nothing', async () => {
      const result = await driveHandler(postHandler, {
        seed,
        payload: { ...payload, phone: PHONE_WITH_LETTERS }
      })

      expect(result.view.context.errors).toEqual({ phone: phoneFormatError })
      expect(result.view.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
      expect(result.after[answerKey]).toBeUndefined()
    })

    it('Should add no transporter to the address book when a phone number holding letters is refused', async () => {
      await driveHandler(postHandler, {
        seed,
        payload: { ...payload, phone: PHONE_WITH_LETTERS }
      })

      expect(
        await addedTransportersOf(authenticatedCredentials.organisationId)
      ).toHaveLength(0)
    })

    it('Should save a 20-character phone number of digits, spaces and + ( ) -', async () => {
      const result = await driveHandler(postHandler, {
        seed,
        payload: { ...payload, phone: PHONE_WITH_EVERY_ALLOWED_SYMBOL }
      })

      expect(result.after[answerKey].address.phone).toBe(
        PHONE_WITH_EVERY_ALLOWED_SYMBOL
      )
    })
  })
}

export const itCarriesTheTrailOnBack = (getHandler, { seed = {}, backSlug }) =>
  it('Should carry the trail on Back when the trader is changing an answer', async () => {
    const result = await driveHandler(getHandler, {
      seed,
      startingFrom: [{ query: reviewChangeLinkQuery() }]
    })

    expect(result.view.context.backLink).toBe(
      withTrail(pagePath(result.journeyId, backSlug), [REVIEW_SLUG])
    )
  })

const addressBookRefusingCreates = () =>
  addressBookAnswering((request) =>
    request.method === 'POST'
      ? { status: 503, statusText: 'Service Unavailable' }
      : addressBookPage([])
  )

export const itLeavesTheSavedTransporterWhenASaveFails = ({
  setId,
  dispatchPages,
  postHandler,
  listGetHandler,
  transporterType,
  answerKey,
  savedTransporterId,
  payload,
  enteredValues
}) => {
  const addSlug = `transporters/add/${transporterType.toLowerCase()}`

  describe(`a failed ${transporterType} add leaves the notification’s transporter as it was`, () => {
    useStubbedJourney(setId, dispatchPages)
    forgetAddedTransportersAroundEachTest()
    resetMocksAndConfigAfterTests()

    const seed = () =>
      transporterAnswer(
        parties().find((record) => record.id === savedTransporterId)
      )

    const expectSavedTransporterKept = async (result) => {
      expectRecoverableSaveFailureKeepingValues(result.response, enteredValues)
      expect(result.after[answerKey]).toEqual(seed()[answerKey])
      expect(result.after.transporterType).toBe(transporterType)

      const list = await driveHandler(listGetHandler, {
        journeyId: result.journeyId,
        seed: result.after,
        state: result.cookies
      })

      expect(
        list.view.context.transporterRows
          .filter((row) => row.checked)
          .map((row) => row.id)
      ).toEqual([savedTransporterId])
      expect(list.view.context.successBanner).toBeNull()
    }

    it('Should keep the saved transporter and show the form at 500 when the address book refuses the new record', async () => {
      addressBookRefusingCreates()

      const result = await driveHandler(postHandler, {
        seed: seed(),
        payload
      })

      await expectSavedTransporterKept(result)
    })

    it('Should keep the saved transporter and show the form at 500 when the notification refuses the save', async () => {
      const result = await driveHandler(postHandler, {
        seed: seed(),
        payload,
        startingFrom: [
          refusingSaves(loggedBackendRefusal('save the transporter'))
        ]
      })

      await expectSavedTransporterKept(result)
    })

    it('Should add nothing to the address book for a post from a page the notification has moved on from', async () => {
      const result = await driveHandler(postHandler, {
        seed: seed(),
        payload: { ...payload, concurrencyToken: 'superseded' },
        pathOf: (journeyId) => pagePath(journeyId, addSlug)
      })

      expect(
        await addedTransportersOf(authenticatedCredentials.organisationId)
      ).toHaveLength(0)
      expect(result.after[answerKey]).toEqual(seed()[answerKey])
    })
  })
}
