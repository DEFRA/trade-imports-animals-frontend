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
 * The answers a single animal carries, in the order the event sends them.
 * `key` is the obligation's export name; the answer key the record stores is
 * the obligation's own `name`, and the code it is sent under is the
 * obligation's own `code`, both supplied by the set. `toWire` reshapes a stored
 * value that the wire states differently. An obligation with no code is not a
 * coded answer and reaches the event by its own route.
 */
export const UNIT_ANSWERS = [
  { key: 'earTag' },
  { key: 'passport' },
  { key: 'microchip' },
  { key: 'tattoo' },
  { key: 'identificationNumber' },
  { key: 'flockId' },
  { key: 'legRing' },
  { key: 'markClip' },
  { key: 'uniqueCode' },
  { key: 'classification' },
  { key: 'birdBreed' },
  { key: 'eggMark' },
  { key: 'identificationMark' },
  { key: 'batchNumber' },
  { key: 'description' },
  { key: 'identificationDetails' },
  { key: 'collectionDate', toWire: isoDateFromDateParts },
  { key: 'productionDate', toWire: isoDateFromDateParts },
  { key: 'hatchingDate', toWire: isoDateFromDateParts },
  { key: 'horseName' },
  { key: 'permanentAddress', toWire: partyFromPermanentAddress }
]

export const UNIT_ANSWER_KEYS = UNIT_ANSWERS.map(({ key }) => key)

export const toWireValue = ({ toWire }, stored) =>
  toWire ? toWire(stored) : stored
