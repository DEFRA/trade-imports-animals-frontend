import { commercialAddress } from '../../services/transporters/test-support.js'

export const transportSaved = {
  portOfEntry: 'GB ABD',
  arrivalDateAtPort: { day: '12', month: '12', year: '2026' },
  meansOfTransport: 'AIRPLANE',
  transportIdentification: 'FR-892-LK',
  transportDocumentReference: 'CMR-2026-884721',
  transporterType: 'Commercial',
  commercialTransporter: {
    name: 'García Livestock Transport SL',
    address: commercialAddress,
    approvalNumber: 'ES-T2-45001294'
  }
}
