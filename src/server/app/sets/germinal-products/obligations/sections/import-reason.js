import { equalsGate } from '../../../../model/obligations/helpers/index.js'
import {
  purposeInInternalMarket,
  reasonForImport
} from '../../../../shared/obligations/import-reason.js'

const destinationCountryReason = {
  code: 'obligation.destinationCountry.applicable.becauseTransit',
  explanation: 'destinationCountry applies when reasonForImport is transit'
}

const portOfExitReason = {
  code: 'obligation.portOfExit.applicable.becauseTransit',
  explanation: 'portOfExit applies when reasonForImport is transit'
}

export { purposeInInternalMarket, reasonForImport }

export const destinationCountry = {
  id: 'f56a7b8c-9d0e-4f12-8034-5b6c7d8e9f01',
  name: 'destinationCountry',
  applyTo: equalsGate(
    reasonForImport,
    'transit',
    { inScope: true, status: 'mandatory', reasons: [destinationCountryReason] },
    { inScope: false }
  )
}

export const portOfExit = {
  id: 'a67b8c9d-0e1f-4023-8145-6c7d8e9f0112',
  name: 'portOfExit',
  applyTo: equalsGate(
    reasonForImport,
    'transit',
    { inScope: true, status: 'mandatory', reasons: [portOfExitReason] },
    { inScope: false }
  )
}
