import {
  equalsGate,
  includesGate
} from '../../../../model/obligations/helpers/index.js'
import {
  purposeInInternalMarket,
  reasonForImport
} from '../../../../shared/obligations/import-reason.js'

const destinationCountryReason = {
  code: 'obligation.destinationCountry.applicable.becauseTransitOrTranshipment',
  explanation:
    'destinationCountry applies when reasonForImport is transit or transhipmentOrOnwardTravel'
}

const portOfExitReason = {
  code: 'obligation.portOfExit.applicable.becauseTransitOrTemporaryAdmissionHorses',
  explanation:
    'portOfExit applies when reasonForImport is transit or temporaryAdmissionHorses'
}

const exitDateReason = {
  code: 'obligation.exitDate.applicable.becauseTemporaryAdmissionHorses',
  explanation:
    'exitDate applies when reasonForImport is temporaryAdmissionHorses'
}

export { purposeInInternalMarket, reasonForImport }

const DESTINATION_COUNTRY_APPLICABLE_REASONS = [
  'transit',
  'transhipmentOrOnwardTravel'
]

export const destinationCountry = {
  id: 'f56a7b8c-9d0e-4f12-8034-5b6c7d8e9f01',
  name: 'destinationCountry',
  applyTo: includesGate(
    reasonForImport,
    DESTINATION_COUNTRY_APPLICABLE_REASONS,
    {
      inScope: true,
      status: 'mandatory',
      reasons: [destinationCountryReason]
    },
    { inScope: false }
  )
}

const PORT_OF_EXIT_APPLICABLE_REASONS = ['transit', 'temporaryAdmissionHorses']

export const portOfExit = {
  id: 'a67b8c9d-0e1f-4023-8145-6c7d8e9f0112',
  name: 'portOfExit',
  applyTo: includesGate(
    reasonForImport,
    PORT_OF_EXIT_APPLICABLE_REASONS,
    {
      inScope: true,
      status: 'mandatory',
      reasons: [portOfExitReason]
    },
    { inScope: false }
  )
}

export const exitDate = {
  id: 'b78c9d0e-1f20-4134-8256-7d8e9f012023',
  name: 'exitDate',
  applyTo: equalsGate(
    reasonForImport,
    'temporaryAdmissionHorses',
    {
      inScope: true,
      status: 'mandatory',
      reasons: [exitDateReason]
    },
    { inScope: false }
  )
}
