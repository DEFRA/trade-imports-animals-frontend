import {
  COMMERCIAL,
  nameKey,
  PRIVATE
} from '../../../../../../../services/transporters/index.js'

export const transporterAnswer = (chosen) =>
  chosen.type === PRIVATE
    ? {
        transporterType: PRIVATE,
        privateTransporter: {
          name: chosen.name,
          address: { ...chosen.address }
        }
      }
    : {
        transporterType: COMMERCIAL,
        commercialTransporter: {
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

export const listedRecordOfSavedTransporter = (records, answers) => {
  const savedName = savedTransporterOf(answers)?.name
  if (!savedName) {
    return undefined
  }
  const savedKey = nameKey(savedName)
  return records.find((record) => nameKey(record.name) === savedKey)
}
