import * as state from '../../engine/index.js'
import {
  HTTP_STATUS_BAD_REQUEST,
  HTTP_STATUS_INTERNAL_SERVER_ERROR
} from '../../lib/http-status.js'
import { hasErrors } from '../../lib/validate/index.js'
import * as kit from '../kit.js'
import * as countries from '../../services/countries/index.js'
import * as importReasonPurpose from '../../services/import-reason-purpose/index.js'
import * as ports from '../../services/ports/index.js'
import {
  importReasonValidation,
  PURPOSE_FIELD,
  TEMPORARY_ADMISSION_DATE_FIELD
} from './validate.js'

const view = 'shared/import-reason-page/template'

const COLLECTED_ANSWERS = [
  'reasonForImport',
  'purposeInInternalMarket',
  'destinationCountry',
  'portOfExit',
  'exitDate'
]

const optionsOffered = (options, offeredCodes) =>
  options.filter(({ value }) => offeredCodes.includes(value))

const countryItems = async (copy) => [
  { value: '', text: copy.country.selectText },
  ...(await countries.countryAndSubdivisionOptionsNamedWithCountry())
]

const portItems = async (copy) => [
  { value: '', text: copy.port.selectText },
  ...(await ports.portOptions())
]

const exitDateField = (copy, values, errors) =>
  kit.dateField(TEMPORARY_ADMISSION_DATE_FIELD, {
    label: copy.date.label,
    labelClasses: '',
    formGroupClasses: 'govuk-!-margin-bottom-6',
    hint: copy.date.hint,
    value: values[TEMPORARY_ADMISSION_DATE_FIELD],
    error: errors[TEMPORARY_ADMISSION_DATE_FIELD]
  })

const optionsWithHints = (options, hints, checkedValue) =>
  options.map((option) => ({
    ...option,
    hint: { text: hints[option.value] },
    checked: option.value === checkedValue
  }))

const viewModel = async (
  pageBinding,
  request,
  current,
  values,
  { errors = {}, recoverableError = false }
) => {
  const { page, copy, reasons, purposes, offersExitDate } = pageBinding
  return {
    ...kit.base(copy.title, {
      backLink: kit.trailBackLink(request),
      journey: current.journey,
      page,
      recoverableError
    }),
    copy,
    values,
    errors,
    errorSummary: kit.errorSummary(errors),
    reasonOptions: optionsWithHints(
      reasons,
      copy.reasonHints,
      values.reasonForImport
    ),
    purposeOptions: optionsWithHints(
      purposes,
      copy.purpose.hints,
      values[PURPOSE_FIELD]
    ),
    countryItems: await countryItems(copy),
    portItems: await portItems(copy),
    exitDateField: offersExitDate
      ? exitDateField(copy, values, errors)
      : undefined
  }
}

export const importReasonPageController = ({
  page,
  copy,
  reasonCodes,
  purposeCodes
}) => {
  const validation = importReasonValidation({ copy, reasonCodes, purposeCodes })
  const meta = { ...page, collects: COLLECTED_ANSWERS, validation }
  const reasons = optionsOffered(importReasonPurpose.reasons(), reasonCodes)
  const purposes = optionsOffered(importReasonPurpose.purposes(), purposeCodes)
  const offersExitDate = reasonCodes.includes('temporaryAdmissionHorses')

  const pageBinding = { page, copy, reasons, purposes, offersExitDate }

  const render = async (request, h, current, values, shown = {}) =>
    h.view(view, await viewModel(pageBinding, request, current, values, shown))

  const get = async (request, h) => {
    const current = await state.get(request, h)
    const { values, errors } = await validation.onStored(current.answers)
    return render(request, h, current, values, { errors })
  }

  const post = async (request, h) => {
    const { values, answers, errors, refusal } = await validation.onSubmit(
      request.payload ?? {}
    )
    if (hasErrors(errors)) {
      if (refusal) {
        kit.logRefusal(request, { fieldErrors: errors, ...refusal })
      }
      const current = await state.get(request, h)
      return (await render(request, h, current, values, { errors })).code(
        HTTP_STATUS_BAD_REQUEST
      )
    }

    const { value: committed, failure } = await kit.recoverableSave(
      request,
      () => state.commit(request, h, answers),
      async () => {
        const current = await state.get(request, h)
        return (
          await render(request, h, current, values, { recoverableError: true })
        ).code(HTTP_STATUS_INTERNAL_SERVER_ERROR)
      }
    )
    if (failure) {
      return failure
    }

    const { scope } = committed
    return h.redirect(kit.nextTarget(request, page, scope))
  }

  return { meta, routes: kit.pageRoutes(page, { get, post }) }
}
