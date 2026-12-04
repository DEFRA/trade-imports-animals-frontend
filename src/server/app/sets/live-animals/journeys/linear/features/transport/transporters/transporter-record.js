import {
  COMMERCIAL,
  PRIVATE
} from '../../../../../../../services/transporters/index.js'

/** The answers that picking a transporter commits: its type, and the private or commercial transporter that type fills. */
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
