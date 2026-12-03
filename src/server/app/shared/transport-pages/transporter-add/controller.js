import { pagePath } from '../../paths.js'
import * as state from '../../../engine/index.js'
import { HTTP_STATUS_BAD_REQUEST } from '../../../lib/http-status.js'
import {
  compose,
  requiredOneOf,
  validate
} from '../../../lib/validate/index.js'
import * as kit from '../../kit.js'
import * as transportReference from '../../../services/transport-reference/index.js'
import { COMMERCIAL } from '../../../services/transporters/index.js'
import {
  chosenTransporterType,
  takeTransporterTypeRestartFlag,
  transporterTypeChosenPatch
} from '../transporter-add-session.js'

const logRefusalUnlessNothingWasChosen = (
  request,
  { errors, transporterType }
) => {
  if (transporterType !== '') {
    kit.logRefusal(request, { fieldErrors: errors, transporterType })
  }
}

const renderHandler =
  ({ page, transportersPage, copy }) =>
  (request, h, journey, values, { errors = {} } = {}) =>
    h.view('shared/transport-pages/transporter-add/transporter-add', {
      ...kit.base(copy.title, {
        backLink: kit.carryTrail(
          request,
          pagePath(journey.journeyId, transportersPage.slug)
        ),
        journey,
        page,
        showJourneyStrip: false
      }),
      copy,
      values,
      errors,
      errorSummary: kit.errorSummary(errors)
    })

export const transporterAddController = ({
  page,
  transportersPage,
  commercialTransporterDetailsPage,
  privateTransporterDetailsPage,
  copy
}) => {
  const fields = compose(
    requiredOneOf(
      'transporterType',
      transportReference.transporterTypes(),
      copy.errors.transporterTypeRequired
    )
  )

  const render = renderHandler({ page, transportersPage, copy })

  const get = async (request, h) => {
    const { journey, answers, flowOnlyAnswers } = await state.get(request, h)
    const restarted = await takeTransporterTypeRestartFlag(
      request,
      h,
      flowOnlyAnswers
    )
    const storedTransporterType =
      chosenTransporterType(flowOnlyAnswers) ?? answers.transporterType ?? ''
    return render(request, h, journey, {
      transporterType: restarted ? '' : storedTransporterType
    })
  }

  const nextSlugForTransporterType = (transporterType) =>
    transporterType === COMMERCIAL
      ? commercialTransporterDetailsPage.slug
      : privateTransporterDetailsPage.slug

  const post = async (request, h) => {
    const payload = request.payload ?? {}
    const { value, errors } = validate(fields, payload)
    const values = { transporterType: value.transporterType ?? '' }
    if (errors) {
      const { journey } = await state.get(request, h)
      logRefusalUnlessNothingWasChosen(request, {
        errors,
        transporterType: values.transporterType
      })
      return render(request, h, journey, values, { errors }).code(
        HTTP_STATUS_BAD_REQUEST
      )
    }

    await state.commit(
      request,
      h,
      transporterTypeChosenPatch(values.transporterType)
    )
    return h.redirect(
      kit.carryTrail(
        request,
        pagePath(
          request.params.journeyId,
          nextSlugForTransporterType(values.transporterType)
        )
      )
    )
  }

  return { routes: kit.pageRoutes(page, { get, post }) }
}
