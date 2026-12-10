import { journeyLogArguments } from '../../../../../../../../common/helpers/logging/journey-log-arguments.js'
import {
  compose,
  pageValidation,
  requiredOneOf
} from '../../../../../../../lib/validate/index.js'
import { copyFor } from '../../../../../../../shared/copy.js'
import * as transporters from '../../../../../../../services/transporters/index.js'
import { organisationIdOf } from '../../../../../../../../common/helpers/organisation-id.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'
import { listedTransporters } from './listed-transporters.js'
import { savedTransporterOf } from './transporter-record.js'

const copy = copyFor({ en, cy }).transporters

const availableRecordsFor = async (request, organisationId) => {
  try {
    return await listedTransporters(organisationId)
  } catch (err) {
    request.logger.warn(
      ...journeyLogArguments(
        { journeyId: request.params?.journeyId, err, organisationId },
        'Address book unavailable while checking a stored transporter pick is still on the list; falling back to the shipped list'
      )
    )
    return transporters.parties()
  }
}

const fields = (_values, context = {}) =>
  context.stored
    ? compose()
    : compose(
        requiredOneOf(
          'transporter',
          context.records.map((record) => record.id),
          copy.errors.transporterRequired
        )
      )

const checks = async (_values, { stored, storedAnswers, request } = {}) => {
  if (!stored || !request) {
    return {}
  }
  const savedTransporter = storedAnswers && savedTransporterOf(storedAnswers)
  if (!savedTransporter) {
    return {}
  }
  const records = await availableRecordsFor(request, organisationIdOf(request))
  return records.some((record) => record.id === savedTransporter.id)
    ? {}
    : { transporter: copy.errors.transporterNoLongerAvailable }
}

export const validation = pageValidation({
  fields,
  checks,
  fromPayload: (payload) => ({
    transporter: String(payload.transporter ?? '').trim()
  }),
  fromAnswers: () => ({ transporter: '' })
})
