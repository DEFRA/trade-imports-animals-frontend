import {
  COMMERCIAL,
  PRIVATE
} from '../../../../../../../services/transporters/index.js'

/** The answers that picking a transporter commits: its type, and the private or commercial transporter that type fills, holding the picked record's id. */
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
