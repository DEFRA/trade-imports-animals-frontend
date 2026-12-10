import { compact } from '../compact.js'
import { isoDateFromDateParts } from '../../../../../../lib/validate/index.js'
import { toWireAddress } from '../../../../../address-book/to-wire-address.js'

const partyFromPermanentAddress = (permanentAddress) =>
  permanentAddress &&
  compact({
    name: permanentAddress.name,
    phone: permanentAddress.phone,
    email: permanentAddress.email,
    address: toWireAddress(permanentAddress.address)
  })

/**
 * The answers a single animal carries, in the order the notification sends
 * them. `key` is both the obligation's export name and the wire key; the
 * answer key the record stores is the obligation's own `name`. `toWire`
 * reshapes a stored value that the wire states differently.
 */
export const UNIT_ANSWERS = [
  { key: 'microchip' },
  { key: 'passport' },
  { key: 'tattoo' },
  { key: 'earTag' },
  { key: 'identificationNumber' },
  { key: 'flockId' },
  { key: 'legRing' },
  { key: 'markClip' },
  { key: 'uniqueCode' },
  { key: 'classification' },
  { key: 'hatchingDate', toWire: isoDateFromDateParts },
  { key: 'collectionDate', toWire: isoDateFromDateParts },
  { key: 'productionDate', toWire: isoDateFromDateParts },
  { key: 'horseName' },
  { key: 'birdBreed' },
  { key: 'eggMark' },
  { key: 'identificationMark' },
  { key: 'batchNumber' },
  { key: 'identificationDetails' },
  { key: 'description' },
  { key: 'permanentAddress', toWire: partyFromPermanentAddress }
]

export const UNIT_ANSWER_KEYS = UNIT_ANSWERS.map(({ key }) => key)

export const toWireValue = ({ toWire }, stored) =>
  toWire ? toWire(stored) : stored
