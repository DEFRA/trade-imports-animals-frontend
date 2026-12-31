import { pagePath } from '../../../../../../../shared/paths.js'
import { TEMPLATES } from '../../../config.js'
import * as state from '../../../../../../../engine/index.js'
import {
  compose,
  maxText,
  requiredMaxText,
  requiredOneOf,
  requiredPhone,
  validate
} from '../../../../../../../lib/validate/index.js'
import * as kit from '../../../../../../../shared/kit.js'
import { copyFor } from '../../../../../../../shared/copy.js'
import * as countries from '../../../../../../../services/countries/index.js'
import {
  PRIVATE,
  saveTransporter
} from '../../../../../../../services/transporters/index.js'
import { organisationIdOf } from '../../../../../../../../common/helpers/organisation-id.js'
import { journeyLogArguments } from '../../../../../../../../common/helpers/logging/journey-log-arguments.js'
import { WIRE_PRIVATE } from '../../../../../../../services/transporters/wire-types.js'
import {
  privateTransporterDetailsPage as page,
  transporterAddPage
} from '../page.js'
import { saveTransporterDetails } from '../transporter-details-save.js'
import { redirectUnlessOwnTransporterType } from '../own-transporter-type.js'
import { storedEnteredTransporter } from '../transporter-add-session.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'

const view = `${TEMPLATES}/features/transport/private-transporter-details/private-transporter-details`

const copy = copyFor({ en, cy }).privateTransporterDetails

const FIELD_ORDER = [
  'nameOrOrganisationName',
  'addressLine1',
  'addressLine2',
  'townOrCity',
  'county',
  'postcode',
  'country',
  'email',
  'phone'
]

const fields = async () => {
  const maxNameLength = 255
  const maxTownLength = 100
  const maxPostcodeLength = 12
  const maxPhoneLength = 20
  const maxEmailLength = 254
  return compose(
    requiredMaxText('nameOrOrganisationName', maxNameLength, {
      required: copy.errors.nameRequired,
      maxLength: copy.errors.nameMaxLength
    }),
    requiredMaxText('addressLine1', maxNameLength, {
      required: copy.errors.addressLine1Required,
      maxLength: copy.errors.addressLine1MaxLength
    }),
    maxText('addressLine2', maxNameLength, copy.errors.addressLine2MaxLength),
    requiredMaxText('townOrCity', maxTownLength, {
      required: copy.errors.townOrCityRequired,
      maxLength: copy.errors.townOrCityMaxLength
    }),
    maxText('county', maxTownLength, copy.errors.countyMaxLength),
    requiredMaxText('postcode', maxPostcodeLength, {
      required: copy.errors.postcodeRequired,
      maxLength: copy.errors.postcodeMaxLength
    }),
    requiredOneOf('country', await countries.addressCountries(), {
      required: copy.errors.countryRequired,
      only: copy.errors.countryFromList
    }),
    requiredMaxText('email', maxEmailLength, {
      required: copy.errors.emailRequired,
      maxLength: copy.errors.emailMaxLength
    }),
    requiredPhone('phone', maxPhoneLength, {
      required: copy.errors.phoneRequired,
      maxLength: copy.errors.phoneMaxLength,
      format: copy.errors.phoneFormat
    })
  )
}

const countryItems = async (heldCountry) => {
  const offered = await countries.addressCountries()
  const openCountry = offered.includes(heldCountry)
    ? heldCountry
    : countries.UNITED_KINGDOM
  return offered.map((name) => ({
    value: name,
    text: name,
    selected: name === openCountry
  }))
}

const render = async (
  request,
  h,
  journey,
  values,
  { errors = {}, recoverableError = false } = {}
) =>
  h.view(view, {
    ...kit.base(copy.title, {
      backLink: kit.carryTrail(
        request,
        pagePath(journey.journeyId, transporterAddPage.slug)
      ),
      journey,
      page,
      recoverableError,
      showJourneyStrip: false
    }),
    copy,
    values,
    errors,
    errorSummary: kit.errorSummary(errors),
    countryItems: await countryItems(values.country)
  })

const addressValues = (address) => ({
  addressLine1: address?.addressLine1 ?? '',
  addressLine2: address?.addressLine2 ?? '',
  townOrCity: address?.townOrCity ?? '',
  county: address?.county ?? '',
  postcode: address?.postcode ?? '',
  country: address?.country ?? '',
  email: address?.email ?? '',
  phone: address?.phone ?? ''
})

const isCountryStale = async (name) => {
  if (!name) {
    return false
  }
  const offered = new Set(await countries.addressCountries())
  return !offered.has(name)
}

const valuesOfSavedPrivateTransporter = (saved) => {
  const address = addressValues(saved?.address)
  return {
    nameOrOrganisationName: saved?.name ?? '',
    ...address
  }
}

const get = async (request, h) => {
  const redirect = await redirectUnlessOwnTransporterType(request, h, PRIVATE)
  if (redirect) {
    return redirect
  }
  const { journey, answers, flowOnlyAnswers } = await state.get(request, h)
  const shownValues =
    storedEnteredTransporter(flowOnlyAnswers, PRIVATE) ??
    valuesOfSavedPrivateTransporter(answers.privateTransporter)
  const staleCountry = await isCountryStale(shownValues.country)
  if (staleCountry) {
    request.logger.info(
      ...journeyLogArguments(
        {
          journeyId: journey.journeyId,
          reason: 'saved-country-not-offered',
          organisationId: organisationIdOf(request)
        },
        'Saved transporter country no longer available'
      )
    )
  }
  const values = {
    ...shownValues,
    country: staleCountry ? '' : shownValues.country
  }
  const errors = staleCountry
    ? { country: copy.errors.countryNoLongerAvailable }
    : {}
  return render(request, h, journey, values, { errors })
}

const trimmedValues = (payload) =>
  Object.fromEntries(
    FIELD_ORDER.map((field) => [field, (payload[field] ?? '').trim()])
  )

const formErrors = async (payload) => {
  const { errors } = validate(await fields(), payload)
  return Object.fromEntries(
    FIELD_ORDER.filter((field) => errors?.[field]).map((field) => [
      field,
      errors[field]
    ])
  )
}

const privateTransporter = async (values) => ({
  name: values.nameOrOrganisationName,
  address: {
    addressLine1: values.addressLine1,
    addressLine2: values.addressLine2,
    townOrCity: values.townOrCity,
    county: values.county,
    postcode: values.postcode,
    country: values.country,
    countryCode: await countries.countryCodeOf(values.country),
    phone: values.phone,
    email: values.email
  }
})

const privateTransporterRecord = async (values) => ({
  privateTransporter: await privateTransporter(values)
})

const saveTransporterToAddressBook = async (request, values) =>
  saveTransporter(
    organisationIdOf(request),
    await privateTransporter(values),
    WIRE_PRIVATE
  )

const post = saveTransporterDetails({
  transporterType: PRIVATE,
  trimmedValues,
  formErrors,
  record: privateTransporterRecord,
  render,
  saveTransporterToAddressBook
})

export const routes = kit.pageRoutes(page, { get, post })
