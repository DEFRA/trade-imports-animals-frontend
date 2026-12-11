import { TEMPLATES } from '../../config.js'
import * as state from '../../../../../../engine/index.js'
import {
  HTTP_STATUS_BAD_REQUEST,
  HTTP_STATUS_INTERNAL_SERVER_ERROR
} from '../../../../../../lib/http-status.js'
import { hasErrors } from '../../../../../../lib/validate/index.js'
import * as kit from '../../../../../../shared/kit.js'
import { copyFor } from '../../../../../../shared/copy.js'
import * as countries from '../../../../../../services/countries/index.js'
import { leaveJourneyLink } from '../../../../../../flow/entry-guard.js'
import { originPage as page } from './page.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'
import {
  prefixFor,
  REGION_CODE_SUFFIX_MAX_LENGTH,
  validation
} from './validate.js'

export const meta = {
  ...page,
  collects: [
    'countryOfOrigin',
    'countryOfOriginSubdivisionCode',
    'regionOfOriginCodeRequirement',
    'regionOfOriginCode',
    'internalReferenceNumber'
  ],
  validation
}
const view = `${TEMPLATES}/features/origin/template`

const copy = copyFor({ en, cy })

const loadCountryItems = async () => [
  { value: '', text: copy.country.selectText },
  ...(await countries.countryAndSubdivisionOptionsNamedWithCountry())
]

const regionCodePrefixesByCountry = (countryItems) =>
  Object.fromEntries(
    countryItems
      .filter(({ value }) => value)
      .map(({ value }) => [value, prefixFor(value)])
  )

const render = async (
  request,
  h,
  journey,
  values,
  { errors = {}, answers = values, recoverableError = false } = {}
) => {
  const countryItems = await loadCountryItems()
  return h.view(view, {
    ...kit.base(copy.title, {
      backLink: kit.trailBackLink(request, {
        fallback: leaveJourneyLink(journey, answers)
      }),
      journey,
      page,
      recoverableError
    }),
    copy,
    values,
    errors,
    errorSummary: kit.errorSummary(errors),
    countryItems,
    regionCodePrefix: prefixFor(values.countryOfOrigin),
    regionCodePrefixesByCountry: regionCodePrefixesByCountry(countryItems),
    regionCodeSuffixMaxLength: REGION_CODE_SUFFIX_MAX_LENGTH
  })
}

const get = async (request, h) => {
  const { journey, answers } = await state.get(request, h)
  const { values, errors } = await validation.onStored(answers)
  return render(request, h, journey, values, { errors, answers })
}

const post = async (request, h) => {
  const { values, answers, errors } = await validation.onSubmit(
    request.payload ?? {}
  )
  if (hasErrors(errors)) {
    const { journey, answers: storedAnswers } = await state.get(request, h)
    return (
      await render(request, h, journey, values, {
        errors,
        answers: storedAnswers
      })
    ).code(HTTP_STATUS_BAD_REQUEST)
  }

  let committed
  const { failure } = await kit.recoverableSave(
    request,
    async () => {
      committed = await state.commit(request, h, answers)
    },
    async () => {
      const { journey, answers: storedAnswers } = await state.get(request, h)
      return (
        await render(request, h, journey, values, {
          answers: storedAnswers,
          recoverableError: true
        })
      ).code(HTTP_STATUS_INTERNAL_SERVER_ERROR)
    }
  )
  if (failure) {
    return failure
  }

  const { scope } = committed
  return h.redirect(kit.nextTarget(request, page, scope))
}

export const routes = kit.pageRoutes(page, { get, post })
