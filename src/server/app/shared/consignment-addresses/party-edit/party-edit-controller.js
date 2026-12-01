import { pagePath } from '../../paths.js'
import * as state from '../../../engine/index.js'
import {
  HTTP_STATUS_BAD_REQUEST,
  HTTP_STATUS_INTERNAL_SERVER_ERROR
} from '../../../lib/http-status.js'
import { validate } from '../../../lib/validate/index.js'
import * as kit from '../../kit.js'
import { copyFor } from '../../copy.js'
import { addressBookCountries } from '../../../services/countries/index.js'
import {
  addressRules,
  FIELDS,
  formValuesOf,
  partyFrom
} from './address-rules.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

const view = 'shared/consignment-addresses/party-edit/party-edit'

const copy = copyFor({ en, cy })

const countryItemsOf = (countries) => [
  { value: '', text: copy.countrySelectText },
  ...countries.map(({ code, name }) => ({ value: code, text: name }))
]

const valuesFrom = (payload = {}) =>
  Object.fromEntries(FIELDS.map((field) => [field, payload[field] ?? '']))

const editPageHelpers = (addressesPage) => {
  const returnHref = (request) => {
    const { honouredSlug } = kit.readReturnMarker(request, [
      addressesPage.slug,
      kit.CYA_SLUG
    ])
    return kit.carryTrail(
      request,
      pagePath(request.params.journeyId, honouredSlug ?? addressesPage.slug)
    )
  }

  const render = async (
    request,
    h,
    journey,
    party,
    { values, errors = {}, recoverableError = false }
  ) =>
    h.view(view, {
      ...kit.base(copy.title, {
        backLink: returnHref(request),
        journey,
        recoverableError
      }),
      copy,
      partyTitle: party.title,
      values,
      errors,
      errorSummary: kit.errorSummary(errors),
      countryItems: countryItemsOf(await addressBookCountries())
    })

  return { returnHref, render }
}

export const partyEditController = ({ page: addressesPage, parties }) => {
  const { returnHref, render } = editPageHelpers(addressesPage)

  const get = (party) => async (request, h) => {
    const { journey, answers } = await state.get(request, h)
    if (!answers[party.id]) {
      return h.redirect(
        kit.carryTrail(request, pagePath(journey.journeyId, party.slug))
      )
    }
    return render(request, h, journey, party, {
      values: formValuesOf(answers[party.id])
    })
  }

  const post = (party) => async (request, h) => {
    const payload = request.payload ?? {}
    if (payload.cancel) {
      return h.redirect(returnHref(request))
    }

    const { journey, answers } = await state.get(request, h)
    if (!answers[party.id]) {
      return h.redirect(
        kit.carryTrail(request, pagePath(journey.journeyId, party.slug))
      )
    }

    const values = valuesFrom(payload)
    const countries = await addressBookCountries()
    const { errors, value } = validate(
      addressRules(countries.map(({ code }) => code)),
      values
    )
    if (errors) {
      return (
        await render(request, h, journey, party, { values, errors })
      ).code(HTTP_STATUS_BAD_REQUEST)
    }

    const { failure } = await kit.recoverableSave(
      request,
      async () => {
        await state.commit(request, h, { [party.id]: partyFrom(value) })
      },
      async () =>
        (
          await render(request, h, journey, party, {
            values,
            recoverableError: true
          })
        ).code(HTTP_STATUS_INTERNAL_SERVER_ERROR)
    )
    if (failure) {
      return failure
    }

    return h.redirect(returnHref(request))
  }

  const routes = parties.flatMap((party) =>
    kit.pageRoutes(
      { slug: party.editSlug, maturity: addressesPage.maturity },
      { get: get(party), post: post(party) }
    )
  )

  return { routes }
}
