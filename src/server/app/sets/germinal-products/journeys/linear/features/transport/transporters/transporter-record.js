import {
  COMMERCIAL,
  PRIVATE
} from '../../../../../../../services/transporters/index.js'

export const transporterAnswer = (chosen) =>
  chosen.type === PRIVATE
    ? {
        transporterType: PRIVATE,
        privateTransporter: {
          id: chosen.id,
          name: chosen.name,
          address: { ...chosen.address }
        }
      }
    : {
        transporterType: COMMERCIAL,
        commercialTransporter: {
          id: chosen.id,
          name: chosen.name,
          address: { ...chosen.address },
          approvalNumber: chosen.approvalNumber
        }
      }

export const chosenTransporterOfType = (answers, transporterType) =>
  transporterType === COMMERCIAL
    ? answers.commercialTransporter
    : answers.privateTransporter

export const savedTransporterOf = (answers) =>
  chosenTransporterOfType(answers, answers.transporterType)

export const idEntryOf = (id) => (id ? { id } : {})
